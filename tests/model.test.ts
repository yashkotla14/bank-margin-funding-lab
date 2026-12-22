import { strict as assert } from "node:assert";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { bridge, benchmark, stress, margin, flagged } from "../src/model.ts";
const { banks } = JSON.parse(readFileSync("public/brief.json", "utf8"));
const b = banks.at(-1),
  a = banks.at(-2);
test("every bridge ties to reported change", () => {
  for (let i = 1; i < banks.length; i++) {
    const r = banks[i],
      p = banks[i - 1];
    if (r.CERT !== p.CERT) continue;
    const delta = Object.values(bridge(p, r)).reduce((s, n) => s + n, 0);
    assert.ok(Math.abs(delta - r.NIMQ + p.NIMQ) < 1e-6);
  }
  assert.ok(Math.abs((margin(b) - margin(a)) * 100 - 7.343589) < 0.00001);
  assert.equal(b.NIMQ - a.NIMQ, 27000);
  assert.ok(flagged(banks.find((r) => r.gap)));
});
test("peer floor and even median", () => {
  assert.equal(benchmark(b.peers.slice(0, 4)), null);
  assert.equal(
    benchmark([1, 2, 4, 7, 9, 10].map((NIMQ) => ({ NIMQ, ERNAST2: 400 }))),
    5.5,
  );
});
test("annual expense in thousands, bounds and monotonicity", () => {
  assert.equal(stress({ ...b, DEPIDOM: 100000 }, 50, 0).added, 500);
  for (const r of banks) {
    assert.equal(stress(r, 0, 0).added, 0);
    assert.equal(stress(r, 0, 100).moved, r.DEPNIDOM);
    assert.ok(stress(r, 51, 5).added > stress(r, 50, 5).added);
    assert.ok(stress(r, 50, 6).added > stress(r, 50, 5).added);
  }
  for (const args of [
    [-1, 0],
    [201, 0],
    [0, 101],
    [0, NaN],
  ])
    assert.throws(() => stress(b, ...args));
});
