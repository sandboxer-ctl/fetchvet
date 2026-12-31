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

test("patient cards scroll with the page above the panel border", () => {
  assert.match(app, /createPortal\(<div className="clinical-patient-sticky">\{card\}<\/div>,document\.querySelector\("\.page"\)\|\|document\.body\)/);
  assert.match(app, /className="clinical-patient-slot"/);
  assert.match(css, /body \.page \.clinical-patient-sticky\{position:absolute!important;top:0!important/);
  assert.match(css, /body \.sheet-mode \.sheet-sticky\{position:static!important/);
});

test("whiteboard patient cards do not show overdue counts", () => {
  const whiteboard = app.slice(app.indexOf("{visible.map(p=>"), app.indexOf("{page!==\"whiteboard\""));
  assert.doesNotMatch(whiteboard, /overdueCount=\{getOverdueCount\(p\)\}/);
});

test("visit summary has no dictation control", () => {
  const summary = app.slice(app.indexOf('page==="discharge"'), app.indexOf('page==="notes"'));
  assert.doesNotMatch(summary, /unified-dictate/);
});

test("footer icon size has no later contradictory 17px override", () => {
  assert.match(css, /body \.bottom-icon-nav>button:not\(\.always-back\)>svg\{width:28px!important;height:28px!important/);
  assert.doesNotMatch(css, /bottom-icon-nav button:not\(\.always-back\) svg\{width:17px/);
  assert.match(css, /body \.bottom-icon-nav>button:not\(\.always-back\)>span\{font:700 12px\/1\.35 Arial,Helvetica,sans-serif!important/);
});
