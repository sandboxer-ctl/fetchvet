import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
const navigationCss = readFileSync(new URL("../src/styles/navigation.css", import.meta.url), "utf8");
const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const card = readFileSync(new URL("../src/components/PatientCard.tsx", import.meta.url), "utf8");

test("page buttons keep component-owned visual variants", () => {
  assert.match(css, /\.primary\s*\{/);
  assert.match(css, /\.secondary\s*\{/);
  assert.doesNotMatch(css, /body \.page button:not\(/);
});

test("patient cards scroll with the page above the panel border", () => {
  assert.match(app, /createPortal\(<div className="clinical-patient-sticky">\{card\}<\/div>,document\.querySelector\("\.page"\)\|\|document\.body\)/);
  assert.match(app, /className="clinical-patient-slot"/);
  assert.match(css, /body \.page \.clinical-patient-sticky\{position:absolute!important;top:0!important/);
  assert.match(css, /width:calc\(100vw - 260px\)!important;max-width:none!important/);
  assert.match(css, /body \.page \.clinical-patient-sticky\{width:calc\(100vw - 18px\)!important;max-width:none!important\}/);
  assert.doesNotMatch(css, /clinical-patient-sticky[^{}]*760px/);
  assert.match(css, /\.sheet-mode \.treatment-list-page>\.sheet-sticky\{position:sticky!important/);
  assert.doesNotMatch(css, /body \.sheet-mode \.sheet-sticky\{position:static!important/);
});

test("whiteboard patient cards do not show overdue counts", () => {
  const whiteboard = app.slice(app.indexOf("{visible.map(p=>"), app.indexOf("{page!==\"whiteboard\""));
  assert.doesNotMatch(whiteboard, /overdueCount=\{getOverdueCount\(p\)\}/);
});

test("visit summary has no dictation control", () => {
  const summary = app.slice(app.indexOf('page==="discharge"'), app.indexOf('page==="notes"'));
  assert.doesNotMatch(summary, /unified-dictate/);
});

test("footer glyphs override the global 14px Lucide rule and footer labels match treatment sheet ORDER / FREQUENCY typography", () => {
  assert.match(css, /#root svg\.lucide\{width:14px!important/);
  assert.match(main, /import "\.\/styles\/navigation\.css";/);
  assert.match(navigationCss, /#root nav\.bottom-icon-nav > button:not\(\.always-back\) > svg\.lucide\.bottom-nav-glyph/);
  assert.match(navigationCss, /width:26px!important/);
  assert.match(navigationCss, /height:26px!important/);
  assert.match(navigationCss, /#root nav\.bottom-icon-nav > button:not\(\.always-back\) > span/);
  assert.match(navigationCss, /font:800 9px(?:\/1\.1)? Arial,sans-serif!important/);
  assert.match(navigationCss, /color:#8196b1!important/);
  assert.match(navigationCss, /letter-spacing:\.09em!important/);
  assert.doesNotMatch(css, /body (?:nav\.)?\.bottom-icon-nav[^{}]*\{[^}]*?(?:height:|font:|font-size:)/s);
  assert.doesNotMatch(css, /html body nav\.bottom-icon-nav/);
});


test("selected-patient cards share Whiteboard width and treatment-sheet inset", () => {
  assert.match(css, /html body \.page\.narrow\{\s*max-width:1050px!important;/);
  assert.match(css, /html body \.page\.narrow > \.panel\{\s*width:100%!important;\s*max-width:850px!important;/);
  assert.match(css, /html body \.sheet-mode \.treatment-list-page > \.sheet-sticky\{[\s\S]*?max-width:1050px!important;[\s\S]*?padding-left:clamp\(18px,4vw,50px\)!important;/);
  assert.match(card, /"patient-row glass sheet-patient-card"\+\(whiteboard\?" whiteboard-card-parity":""\)/);
  assert.match(app, /const renderClinicalPatientCard=\(p:Patient,sticky=true\)=>\{const card=<PatientCard[^;]+variant="whiteboard"/);
});

test("bottom navigation labels match the treatment sheet ORDER / FREQUENCY heading", () => {
  assert.match(navigationCss, /font:800 9px(?:\/1\.1)? Arial,sans-serif!important/);
  assert.match(navigationCss, /letter-spacing:\.09em!important/);
  assert.match(css, /\.treatment-matrix-head \.treatment-order-label\{[^}]*font:800 9px Arial,sans-serif;letter-spacing:\.09em/);
});


test("SOAP through Notes stay disabled until a Whiteboard patient is selected", () => {
  const chrome = readFileSync(new URL("../src/components/AppChrome.tsx", import.meta.url), "utf8");
  assert.match(chrome, /aria-label="SOAP"[^>]*disabled=\{!hasSelectedPatient\}/);
  assert.match(chrome, /aria-label="dvm orders"[^>]*disabled=\{!hasSelectedPatient\}/);
  assert.match(chrome, /aria-label="TREATMENTS"[^>]*disabled=\{!hasSelectedPatient\}/);
  assert.match(chrome, /aria-label="visit summary"[^>]*disabled=\{!hasSelectedPatient\}/);
  assert.match(chrome, /aria-label="notes"[^>]*disabled=\{!hasSelectedPatient\}/);
  assert.match(app, /onNotes=\{\(\)=>openSelectedPatientPage\("notes"\)\}/);
  assert.match(app, /setActivePatientId\(null\);setLogged\(false\);setPage\("whiteboard"\)/);
  assert.match(css, /body \.bottom-icon-nav>button:disabled\{[^}]*color:#c6cbd2!important/);
});

test("page panels and form controls share consistent spacing tokens", () => {
  assert.match(css, /html body \.page \.panel\.glass\{[^}]*padding:18px!important/);
  assert.match(css, /html body \.page \.panel\.glass \.fields\{[\s\S]*?gap:12px!important/);
  assert.match(css, /html body \.page \.panel\.glass :is\(input[^}]*padding:11px 12px!important/);
  assert.match(css, /@media\(max-width:560px\)\{\s*html body \.page \.panel\.glass\{\s*padding:14px!important/);
});
