import { auth } from "./session";
export async function call(d, serverIndex, op, data = {}) {
  const s = (await auth?.auth.getSession())?.data.session;
  if (!s || !d?.guild) throw Error("Sign in with linked Discord to continue.");
  const r = await fetch("/.netlify/functions/studio", {
    method: "POST",
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: "Bearer " + s.access_token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...data,
      action: op === "pitch" ? "pitch" : "v11",
      op,
      serverIndex,
      guild: d.guild,
    }),
  });
  const a = await r.json();
  if (!r.ok) throw Error(a.error || "Connection lost. Try again.");
  if ((await auth.auth.getSession()).data.session?.user.id !== s.user.id)
    throw Error("Session changed.");
  return a;
}
export function download(url, name) {
  let a = document.createElement("a");
  a.download = name;
  a.href = url;
  a.click();
}
export const pages = {
  "/admin/mission": ["Mission Control", "board"],
  "/events": ["Studio events", "events"],
  "/account/data": ["Data & alerts", "privacy"],
  "/progress": ["Development", "feed"],
  "/dashboard/desk": ["Case history", "desk"],
};
