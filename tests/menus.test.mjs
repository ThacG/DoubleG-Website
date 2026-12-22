import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

test("all selections go through the themed picker", () => {
  const src = new URL("../src/", import.meta.url);
  for (const file of readdirSync(src, { recursive: true })) {
    if (file !== "Picker.tsx" && /\.[jt]sx$/.test(file))
      assert.doesNotMatch(
        readFileSync(new URL(file, src), "utf8"),
        /<select\b/i,
        file,
      );
  }
});
