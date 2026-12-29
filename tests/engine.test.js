import { test } from "node:test";
import assert from "node:assert/strict";
import { calculate, example } from "../site/engine.js";
const [options, rows] = example;
test("worked example", () => {
  const result = calculate(options, rows);
  assert.equal(result[0], "530.00");
  assert.equal(result[2].length, rows.length);
});
test("row boundaries", () => {
  assert.throws(() => calculate(options, []));
  assert.throws(() => calculate(options, Array(51).fill(rows[0])));
  assert.equal(calculate(options, Array(50).fill(rows[0]))[2].length, 50);
});
test("reject missing or malformed values", () => {
  for (const v of [
    "",
    null,
    NaN,
    "-1",
    "1e4",
    "0.0000001",
    "1,000",
    "9".repeat(40),
  ]) {
    assert.throws(() => calculate([v], rows));
    assert.throws(() => calculate(options, [[v]]));
  }
});
test("domain boundaries", () => {
  assert.equal(
    calculate(
      [10],
      [
        [1, 20, 0],
        [2, 0, 0],
      ],
    )[2][1][0],
    "Lowest bid",
  );
  assert.equal(calculate([1], [[0, 0, 0]])[0], "0.00");
});

test("reject malformed shapes and preserve the original inputs", () => {
  const copy = structuredClone(example);
  assert.throws(() => calculate([], rows));
  assert.throws(() => calculate(options, new Array(1)));
  assert.throws(() => calculate(options, [[...rows[0], 1]]));
  const invalid = structuredClone(rows);
  invalid[0][0] = [invalid[0][0]];
  assert.throws(() => calculate(options, invalid));
  calculate(options, rows);
  assert.deepEqual(example, copy);
});

test("Minimum order crossover", () => {
  assert.equal(calculate([100], [[4, 150, 0], [5, 50, 30]])[0], "530.00");
});

test("next whole-unit crossover includes exact ties and the following winner", () => {
  const entries = [[4, 150, 0], [5, 50, 30]];
  assert.match(calculate([100], entries)[3], /at 114 units: Row 1, Row 2 tie for lowest · Delivered cost 600.00/);
  assert.match(calculate([114], entries)[3], /at 115 units: Row 1 lowest · Delivered cost 600.00/);
  assert.match(calculate([115], entries)[3], /No higher-volume change/);
});

test("find the first integer reversal without an exact tie", () => {
  assert.match(calculate([100], [[4, 150, 1], [5, 0, 30]])[3], /at 115 units: Row 1 lowest · Delivered cost 601.00/);
});

test("minimum-order plateau can end a persistent tie and third supplier must win overall", () => {
  assert.match(calculate([1], [[1, 10, 0], [2, 5, 0]])[3], /at 6 units: Row 1 lowest/);
  assert.match(calculate([100], [[4, 150, 0], [5, 50, 30], [1, 0, 0]])[3], /No higher-volume change/);
});

test("crossover search agrees with exhaustive integer search on deterministic fixtures", () => {
  let seed = 135;
  function rand(limit) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed % limit; }
  for (let i = 0; i < 40; i++) {
    const entries = Array.from({length: 2 + rand(4)}, () => [rand(8), rand(12), rand(12)]);
    const goal = 1 + rand(15);
    const signature = q => {
      const costs = entries.map(([rate,min,fee]) => rate * Math.max(q, min) + fee);
      return costs.map((v,j) => v === Math.min(...costs) ? j : null).filter(v => v !== null).join(",");
    };
    const base = signature(goal);
    let expected = null;
    for (let q = goal+1; q <= 200; q++) if (signature(q) !== base) { expected=q; break; }
    const report = calculate([goal], entries)[3];
    if (expected !== null) assert.ok(report.startsWith("Next demand crossover at " + expected + " units:"), report);
    else assert.ok(report.startsWith("No higher-volume change"), report);
  }
});
