// Words the game does not know yet. Game servers POST counts with their own key, which opens nothing else.
// GET lists what the founders approved. Yuki keeps the totals. No player IDs or names pass through here.
import { createHash, timingSafeEqual } from "node:crypto";
const reply = (status, body, cache = "no-store") =>
  Response.json(body, { status, headers: { "Cache-Control": cache } });
const same = (a, b) =>
  timingSafeEqual(
    createHash("sha256").update(a).digest(),
    createHash("sha256").update(b).digest(),
  );
const blanks = ["Target", "Place", "Monster", "Twist"];
async function yuki(body) {
  const { STUDIO_BRIDGE_URL: url, STUDIO_BRIDGE_SECRET: secret } = process.env;
  if (!url?.startsWith("https://") || !secret || secret.length < 32)
    throw Error("bridge");
  return fetch(new URL("/studio", url), {
    method: "POST",
    redirect: "error",
    headers: {
      Authorization: "Bearer " + secret,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
}
export default async function words(req) {
  try {
    if (req.method === "GET") {
      const res = await yuki({ action: "wanted12" });
      const list = res.ok ? (await res.json()).words : null;
      if (!Array.isArray(list)) return reply(503, { error: "List unavailable." });
      return reply(
        200,
        {
          words: list.map(({ blank, word, n, state }) => ({
            blank,
            word,
            n,
            state,
          })),
        },
        "public, max-age=300",
      );
    }
    if (req.method !== "POST") return reply(405, { error: "Use GET or POST" });
    const key = process.env.GAME_WORDS_KEY;
    if (!key || key.length < 32) return reply(503, { error: "Not configured." });
    if (!same(req.headers.get("x-game-key") || "", key))
      return reply(401, { error: "Wrong key." });
    const text = await req.text();
    if (text.length > 8000) return reply(413, { error: "Too large." });
    let data;
    try {
      data = JSON.parse(text);
    } catch {}
    const ok =
      typeof data?.batch === "string" &&
      data.batch.length <= 40 &&
      Array.isArray(data.words) &&
      data.words.length > 0 &&
      data.words.length <= 40 &&
      data.words.every(
        (w) =>
          blanks.includes(w?.blank) &&
          typeof w.word === "string" &&
          w.word.length > 0 &&
          w.word.length <= 60 &&
          Number.isInteger(w.n) &&
          w.n > 0 &&
          w.n <= 50,
      );
    if (!ok) return reply(400, { error: "Check the words." });
    const res = await yuki({
      action: "count12",
      batch: data.batch,
      words: data.words.map(({ blank, word, n }) => ({ blank, word, n })),
    });
    // 400: sending it again will not help, so the game should drop it. Anything else is worth another try.
    if (res.status === 400) return reply(400, { error: "Refused." });
    const out = res.ok ? await res.json() : null;
    if (out?.ok !== true) return reply(502, { error: "Yuki did not answer." });
    return reply(200, { ok: true, counted: out.counted });
  } catch {
    return reply(503, { error: "Yuki is unavailable." });
  }
}
