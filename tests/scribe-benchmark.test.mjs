import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const cases = JSON.parse(readFileSync(new URL("./fixtures/scribe-benchmark.json", import.meta.url), "utf8"));

test("synthetic scribe benchmark has unique, reviewable cases", () => {
  assert.ok(cases.length >= 8);
  assert.equal(new Set(cases.map(item => item.id)).size, cases.length);
  for (const item of cases) {
    assert.ok(item.id);
    assert.ok(["soap", "physical_exam", "visit_summary"].includes(item.task));
    assert.ok(item.source && typeof item.source === "object");
    assert.ok(Array.isArray(item.must_preserve) && item.must_preserve.length > 0);
    assert.ok(Array.isArray(item.must_not_infer));
    assert.ok(Array.isArray(item.critical_categories) && item.critical_categories.length > 0);
  }
});

test("synthetic scribe benchmark covers high-risk clinical fidelity categories", () => {
  const categories = new Set(cases.flatMap(item => item.critical_categories));
  for (const category of [
    "polarity", "attribution", "hallucination", "medication fidelity",
    "numeric", "status", "laterality", "uncertainty"
  ]) {
    assert.ok(categories.has(category), "missing benchmark category: " + category);
  }
});
