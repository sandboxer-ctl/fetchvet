import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");

test("page buttons keep component-owned visual variants", () => {
  assert.match(css, /\.primary\s*\{/);
  assert.match(css, /\.secondary\s*\{/);
  assert.doesNotMatch(css, /body \.page button:not\(/);
});

test("non-treatment patient cards render outside backdrop-filter panels", () => {
  assert.match(app, /createPortal\(<div className="clinical-patient-sticky">\{card\}<\/div>,document\.body\)/);
  assert.match(app, /className="clinical-patient-slot"/);
  assert.match(css, /\.page \.panel\.glass:has\(\.clinical-patient-slot\)\{margin-top:118px!important;padding-top:initial!important\}/);
});

test("footer icon size has no later contradictory 17px override", () => {
  assert.match(css, /body \.bottom-icon-nav>button:not\(\.always-back\)>svg\{width:24px!important;height:24px!important/);
  assert.doesNotMatch(css, /bottom-icon-nav button:not\(\.always-back\) svg\{width:17px/);
});
