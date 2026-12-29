import test from "node:test";
import assert from "node:assert/strict";
import words from "../netlify/functions/words.mjs";
const key = "k".repeat(40),
  secret = "x".repeat(64);
Object.assign(process.env, {
  STUDIO_BRIDGE_URL: "https://railway.test",
  STUDIO_BRIDGE_SECRET: secret,
  GAME_WORDS_KEY: key,
});
const good = {
  batch: "a".repeat(36),
  words: [{ blank: "Monster", word: "shark", n: 2 }],
};
const post = (body = good, k = key) =>
  words(
    new Request("https://test/", {
      method: "POST",
      headers: k ? { "x-game-key": k } : {},
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
test("words need the game key, and nothing reaches Yuki without it", async (t) => {
  const f = t.mock.method(global, "fetch", async () => Response.json({}));
  for (const k of ["", "wrong", key + "x"])
    assert.equal((await post(good, k)).status, 401);
  assert.equal(f.mock.calls.length, 0);
});
test("a batch is passed on without anything extra", async (t) => {
  const f = t.mock.method(global, "fetch", async () =>
    Response.json({ ok: true, counted: 2 }),
  );
  const res = await post({
    ...good,
    uid: 1,
    words: [{ ...good.words[0], player: "Ann" }],
  });
  assert.deepEqual(await res.json(), { ok: true, counted: 2 });
  const [url, init] = f.mock.calls[0].arguments;
  assert.equal(url.href, "https://railway.test/studio");
  assert.equal(init.headers.Authorization, "Bearer " + secret);
  assert.deepEqual(JSON.parse(init.body), { action: "count12", ...good });
});
test("broken batches stop here", async (t) => {
  const f = t.mock.method(global, "fetch", async () => Response.json({}));
  const w = good.words[0];
  for (const body of [
    "{",
    "null",
    {},
    { ...good, words: [] },
    { ...good, batch: 5 },
    { ...good, words: Array(41).fill(w) },
    { ...good, words: [{ ...w, blank: "Office" }] },
    { ...good, words: [{ ...w, n: 1.5 }] },
    { ...good, words: [{ ...w, word: "a".repeat(61) }] },
    { ...good, words: [null] },
  ])
    assert.equal((await post(body)).status, 400);
  assert.equal((await post("x".repeat(9000))).status, 413);
  assert.equal(f.mock.calls.length, 0);
});
test("the game learns whether trying again makes sense", async (t) => {
  let status = 400;
  t.mock.method(global, "fetch", async () => {
    if (!status) throw Error("offline");
    return Response.json({ error: "secret detail" }, { status });
  });
  assert.equal((await post()).status, 400);
  status = 503;
  const res = await post();
  assert.equal(res.status, 502);
  assert.ok(!(await res.text()).includes("secret detail"));
  status = 0;
  assert.equal((await post()).status, 503);
  delete process.env.GAME_WORDS_KEY;
  assert.equal((await post()).status, 503);
  process.env.GAME_WORDS_KEY = key;
});
test("everybody may read the approved list", async (t) => {
  t.mock.method(global, "fetch", async () =>
    Response.json({
      words: [
        { blank: "Monster", word: "shark", n: 9, state: "planned", ticket: 4 },
      ],
    }),
  );
  const res = await words(new Request("https://test/"));
  assert.match(res.headers.get("Cache-Control"), /max-age=300/);
  assert.deepEqual(await res.json(), {
    words: [{ blank: "Monster", word: "shark", n: 9, state: "planned" }],
  });
  assert.equal(
    (await words(new Request("https://test/", { method: "PUT" }))).status,
    405,
  );
});
