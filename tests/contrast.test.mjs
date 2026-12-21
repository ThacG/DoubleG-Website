import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
function luminance(hex) {
  const [r, g, b] = hex
    .match(/../g)
    .map((pair) => parseInt(pair, 16) / 255)
    .map((k) => (k <= 0.04045 ? k / 12.92 : ((k + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
test("Meet Yuki sets both colours independently of inherited theme text", () => {
  for (const selector of [
    ".picture b",
    ".picture:is(:hover, :focus-visible) b",
  ]) {
    const rule = css.split(selector + " {")[1].split("}")[0];
    const color = rule.match(/\bcolor:\s*([^;]+)/)[1];
    const background = rule.match(/background:\s*([^;]+)/)[1];
    const [light, dark] = [color, background]
      .map((c) =>
        luminance(
          c === "white" || c === "#fff" ? "ffffff" : c.replace("#", ""),
        ),
      )
      .sort((a, b) => b - a);
    assert.ok((light + 0.05) / (dark + 0.05) >= 4.5);
  }
});
