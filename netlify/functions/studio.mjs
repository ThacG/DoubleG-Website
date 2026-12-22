// Each V7 deployment owns one guild, bot set and database. Only this server-side
// allowlist can select an upstream. Never accept a URL or member ID from a client.
const reply = (status, error, more = {}) =>
  Response.json(
    { error, ...more },
    { status, headers: { "Cache-Control": "no-store" } },
  );
export default async function relay(req) {
  if (req.method === "GET" && new URL(req.url).searchParams.has("status")) {
    try {
      const road = new URL(req.url).searchParams.get("status") === "road";
      const { STUDIO_BRIDGE_URL: url, STUDIO_BRIDGE_SECRET: secret } =
        process.env;
      if (!url?.startsWith("https://") || !secret || secret.length < 32)
        return reply(503, "Status unavailable.");
      const result = await fetch(new URL("/studio", url), {
        method: "POST",
        redirect: "error",
        headers: {
          Authorization: "Bearer " + secret,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: road ? "road9" : "status9" }),
        signal: AbortSignal.timeout(6000),
      });
      if (!result.ok) return reply(503, "Status unavailable.");
      const { status, at, items, release } = await result.json();
      if (road && Array.isArray(items))
        return Response.json(
          {
            items: items.map(({ n, summary, stage, voting }) => ({
              n,
              summary,
              stage,
              voting,
            })),
          },
          { headers: { "Cache-Control": "public, max-age=30" } },
        );
      if (!status) return reply(503, "Status unavailable.");
      return Response.json(
        {
          status: Object.fromEntries(
            ["yuki", "atlas", "nova", "mira", "echo", "sage", "isla"].map(
              (k) => [k, typeof status[k] === "boolean" ? status[k] : null],
            ),
          ),
          at: Number(at),
          release: release===11?11:null,
        },
        { headers: { "Cache-Control": "public, max-age=30" } },
      );
    } catch {
      return reply(503, "Status unavailable.");
    }
  }
  if (req.method === "GET") {
    const query = new URL(req.url).searchParams,
      tag = query.get("card"),
      index = Number(query.get("server") || 0);
    if (
      !/^[a-f0-9]{10}$/.test(tag || "") ||
      !Number.isSafeInteger(index) ||
      index < 0
    )
      return reply(400, "Invalid pass");
    try {
      const t = [
        {
          url: process.env.STUDIO_BRIDGE_URL,
          secret: process.env.STUDIO_BRIDGE_SECRET,
        },
        ...JSON.parse(process.env.STUDIO_EXTRA_SERVERS || "[]"),
      ][index];
      if (!t?.url?.startsWith("https://") || !t.secret || t.secret.length < 32)
        return reply(404, "Pass unavailable");
      const res = await fetch(new URL("/studio", t.url), {
        method: "POST",
        headers: {
          Authorization: "Bearer " + t.secret,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "public", tag }),
        redirect: "error",
        signal: AbortSignal.timeout(6500),
      });
      const { card } = await res.json();
      return Response.json(
        { card: card || null },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch {
      return reply(503, "Pass unavailable");
    }
  }
  if (req.method !== "POST") return reply(405, "Use POST");
  const env = process.env;
  if (
    !env.STUDIO_BRIDGE_URL ||
    !env.STUDIO_BRIDGE_SECRET ||
    !env.VITE_SUPABASE_URL ||
    !env.VITE_SUPABASE_ANON_KEY
  )
    return reply(503, "The studio connection is not configured.");
  const authorization = req.headers.get("authorization");
  if (!authorization?.startsWith("Bearer "))
    return reply(401, "Sign in again.");
  let servers = [];
  try {
    const identity = await fetch(
      new URL("/auth/v1/user", env.VITE_SUPABASE_URL),
      {
        headers: { apikey: env.VITE_SUPABASE_ANON_KEY, authorization },
        redirect: "error",
        signal: AbortSignal.timeout(6000),
      },
    );
    if (!identity.ok) return reply(401, "Your session expired. Sign in again.");
    const user = await identity.json();
    // Only use claims from the same bearer already validated by Supabase above.
    if (user.factors?.some((f) => f.status === "verified")) {
      let claims;
      try {
        claims = JSON.parse(
          Buffer.from(
            authorization.slice(7).split(".")[1],
            "base64url",
          ).toString(),
        );
      } catch {}
      if (!user.id || claims?.sub !== user.id || claims?.aal !== "aal2")
        return reply(403, "Complete two-factor verification in Security.", {
          mfa: true,
        });
    }
    const discord = user.identities?.find((i) => i.provider === "discord");
    const uid = discord?.id;
    if (typeof uid !== "string" || !/^\d{15,20}$/.test(uid))
      return reply(403, "Link Discord to see your studio account.");
    const json = await req.text();
    if (json.length > 950000) return reply(413, "Request too large.");
    let data;
    try {
      data = JSON.parse(json);
    } catch {
      return reply(400, "Invalid request.");
    }
    if (!data || Array.isArray(data) || typeof data !== "object")
      return reply(400, "Invalid request.");
    if (
      json.length > 30000 &&
      !(
        data.action === "open" &&
        data.kind === "bug" &&
        typeof data.image === "string" &&
        data.image.length <= 934000 &&
        JSON.stringify({ ...data, image: null }).length <= 4096
      )
    )
      return reply(413, "Attachment too large.");
    const targets = [
      {
        name: "DoubleG Studio",
        url: env.STUDIO_BRIDGE_URL,
        secret: env.STUDIO_BRIDGE_SECRET,
      },
      ...JSON.parse(env.STUDIO_EXTRA_SERVERS || "[]"),
    ];
    servers = targets.map((t) => t.name);
    const index = data.serverIndex ?? 0;
    if (!Number.isSafeInteger(index) || index < 0 || index >= targets.length)
      return reply(400, "Select a studio.", { servers });
    const target = targets[index];
    const url = new URL("/studio", target.url);
    if (
      url.protocol !== "https:" ||
      !target.secret ||
      target.secret.length < 32
    )
      return reply(503, "Check HTTPS and the bridge secret.", { servers });
    const result = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + target.secret,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...data, uid }),
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!result.headers.get("content-type")?.includes("application/json"))
      return reply(502, "The Railway bridge is unavailable.", { servers });
    return Response.json(
      { ...(await result.json()), servers },
      {
        status: result.status,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch {
    return reply(
      502,
      "The studio did not respond. Refresh before retrying a change.",
      { servers },
    );
  }
}
