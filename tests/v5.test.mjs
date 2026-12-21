import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { make, step, hazard } from "../src/engine.mjs";
const opts = {
  seed: 1,
  code: "00000",
  hero: 1,
  perks: Array(10).fill(0),
  floor: 5,
};
test("legacy sessions stay unchanged and new sweeps give warning", () => {
  const legacy = make(opts),
    s = make({ ...opts, version: 10 });
  assert.equal(legacy.supply, null);
  s.t = 34;
  assert.equal(hazard(s, 30), 1);
  s.t = 52;
  assert.equal(hazard(s, 30), 2);
  assert.equal(hazard(legacy, 30), 0);
});
test("pickups consumed once with three effects", () => {
  for (let seed of [3, 4, 5]) {
    let s = make({ ...opts, version: 10, seed });
    s.player = { ...s.supply };
    s.skill = 30;
    step(s, "0");
    assert.equal(s.supply, null);
    assert.ok([s.inv, s.rush, s.hp - 3][seed % 3] > 0);
  }
});
test("all audio mapped to unique local MP3 files", () => {
  let a = JSON.parse(
    readFileSync(new URL("../audio-v5.json", import.meta.url)),
  );
  assert.equal(new Set(a.map((x) => x.file)).size, 42);
  assert.equal(new Set(a.map((x) => x.voice).filter(Boolean)).size, 7);
  for (const { file } of a)
    assert.ok(
      readFileSync(new URL("../public/audio/" + file, import.meta.url)).length >
        3000,
    );
});
