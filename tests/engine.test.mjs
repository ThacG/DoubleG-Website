import test from "node:test";
import assert from "node:assert/strict";
import { contract, make, outcome, step } from "../src/engine.mjs";
const options = {
  seed: 1553,
  code: "30130",
  hero: 0,
  perks: Array(10).fill(0),
  floor: 1,
};
test("same guard replay as Railway test_v8", () => {
  const keys = "7".repeat(20) + "0".repeat(99) + "3".repeat(17);
  assert.equal(contract(1553), "30130");
  assert.deepEqual(outcome(options, keys), {
    done: "won",
    damage: 0,
    t: 136,
    got: 1,
    bonus: false,
  });
  assert.throws(() => outcome(options, keys + "0"));
});
test("all reel positions and boss layouts initialise", () => {
  let codes = new Set();
  for (let i = 0; i < 30000; i++) {
    const code = contract(i);
    codes.add(code);
    const s = make({ ...options, seed: i + 1, code, floor: 5, hero: i % 7 });
    assert.ok(s.boss);
    assert.ok(
      s.items.every(
        (o) =>
          !s.walls.includes(Math.floor(o.y / 16) * 15 + Math.floor(o.x / 16)),
      ),
    );
    step(s, "i");
  }
  assert.equal(codes.size, 30000);
});
test("identical controls and seed give identical outcomes across every hero", () => {
  for (let i = 0; i < 140; i++) {
    const opts = { ...options, code: contract(17777 * i + 2), hero: i % 7 };
    const game = make(opts);
    let keys = "";
    while (!game.done && keys.length < 481) {
      let k = "i71209530"[keys.length % 9];
      keys += k;
      step(game, k);
    }
    assert.ok(game.done);
    assert.equal(outcome(opts, keys).done, game.done);
  }
});
