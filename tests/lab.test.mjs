import { test } from "node:test";
import assert from "node:assert/strict";
import { contract } from "../src/catalogue.mjs";
test("all Lab codes classify independently of arcade codes", () => {
  let count = 0;
  for (let i = 0; i < 100000; i++) {
    const v = contract(String(i).padStart(5, "0"));
    assert.ok(v.level && v.icons.every(Boolean));
    count += Number(v.prototype);
  }
  assert.equal(count, 16);
  assert.throws(() => contract("abcde"));
  assert.equal(contract("00202").place, "Moon base");
});
