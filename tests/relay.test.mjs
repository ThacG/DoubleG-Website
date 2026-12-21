import test from "node:test";
import assert from "node:assert/strict";
import relay from "../netlify/functions/studio.mjs";
const uid = "123456789012345678",
  secret = "x".repeat(64);
Object.assign(process.env, {
  VITE_SUPABASE_URL: "https://test.supabase.co",
  VITE_SUPABASE_ANON_KEY: "public",
  STUDIO_BRIDGE_URL: "https://railway.test",
  STUDIO_BRIDGE_SECRET: secret,
  STUDIO_EXTRA_SERVERS: JSON.stringify([
    { name: "Second", url: "https://second.test", secret: "s".repeat(40) },
  ]),
});
const call = (body = {}, token = "Bearer session") =>
  relay(
    new Request("https://test/", {
      method: "POST",
      headers: { Authorization: token },
      body: JSON.stringify(body),
    }),
  );
const discord = { identities: [{ id: uid, provider: "discord" }] };
test("missing session rejected without contacting upstream", async () =>
  assert.equal((await call({}, "")).status, 401));
test("unverified identity and editable metadata cannot assert membership", async (t) => {
  const fetch = t.mock.method(global, "fetch", async () =>
    Response.json({
      user_metadata: { sub: uid },
      identities: [{ id: uid, provider: "email" }],
    }),
  );
  assert.equal((await call({ uid })).status, 403);
  assert.equal(fetch.mock.calls.length, 1);
});
test("expired credentials fail closed", async (t) => {
  t.mock.method(global, "fetch", async () =>
    Response.json({}, { status: 401 }),
  );
  assert.equal((await call()).status, 401);
});
test("trusted Discord id overrides request, secrets stay server-side", async (t) => {
  const f = t.mock.method(global, "fetch", async (url) =>
    Response.json(
      url.hostname === "test.supabase.co" ? discord : { name: "Member" },
    ),
  );
  const res = await call({ uid: "wrong", url: "http://wrong.test" });
  const [url, init] = f.mock.calls[1].arguments;
  assert.equal(url.href, "https://railway.test/studio");
  assert.equal(JSON.parse(init.body).uid, uid);
  assert.equal(init.headers.Authorization, "Bearer " + secret);
  assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  assert.deepEqual(await res.json(), {
    name: "Member",
    servers: ["DoubleG Studio", "Second"],
  });
});
test("per-server routing uses a fixed list and independent secrets", async (t) => {
  const f = t.mock.method(global, "fetch", async (url) =>
    Response.json(url.hostname === "test.supabase.co" ? discord : {}),
  );
  assert.equal((await call({ serverIndex: 5 })).status, 400);
  assert.equal((await call({ serverIndex: 1 })).status, 200);
  const [url, init] = f.mock.calls[2].arguments;
  assert.equal(url.hostname, "second.test");
  assert.equal(init.headers.Authorization, "Bearer " + "s".repeat(40));
});
test("verified factors require an elevated Supabase session before any studio data", async (t) => {
  const f = t.mock.method(global, "fetch", async (url) =>
    Response.json(
      url.hostname === "test.supabase.co"
        ? { ...discord, id: "a", factors: [{ status: "verified" }] }
        : { ok: true },
    ),
  );
  const bearer = (aal, sub = "a") =>
    "Bearer header." +
    Buffer.from(JSON.stringify({ aal, sub })).toString("base64url") +
    ".signature";
  for (const token of ["Bearer no-claims", bearer("aal1"), bearer("aal2", "b")])
    assert.equal((await call({}, token)).status, 403);
  assert.equal(f.mock.calls.length, 3);
  assert.equal((await call({}, bearer("aal2"))).status, 200);
});
test("status exposes only known worker booleans", async (t) => {
  t.mock.method(global, "fetch", async () =>
    Response.json({
      at: 12,
      status: { yuki: true, foo: "secret", nova: "private" },
      uid: "secret",
    }),
  );
  const result = await (
    await relay(new Request("https://test/?status"))
  ).json();
  assert.equal(result.status.yuki, true);
  assert.equal(result.status.nova, null);
  assert.equal(result.status.foo, undefined);
  assert.equal(result.uid, undefined);
});
