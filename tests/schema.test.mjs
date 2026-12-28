import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
const sql = readFileSync(new URL("../migrations/0001_treatment_first.sql", import.meta.url), "utf8");
function db() { const d = new DatabaseSync(":memory:"); d.exec(sql); return d; }
test("treatment-first schema creates its core clinical records", () => {
  const d = db();
  const names = d.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(x => x.name);
  for (const n of ["hospitals","users","patients","treatment_sheets","treatment_entries","treatment_entry_events","vital_observations","soap_documents","discharge_documents","audit_events"]) assert.ok(names.includes(n), "missing "+n);
  d.close();
});
test("CPR state cannot silently default to a clinical decision", () => {
  const d = db();
  d.prepare("INSERT INTO hospitals(id,name) VALUES('h','Demo')").run();
  d.prepare("INSERT INTO patients(id,hospital_id,pet_name,owner_last_name) VALUES('p','h','Milo','Morgan')").run();
  assert.equal(d.prepare("SELECT cpr_status FROM patients WHERE id='p'").get().cpr_status, "not_established");
  assert.throws(() => d.prepare("UPDATE patients SET cpr_status='unknown' WHERE id='p'").run());
  d.close();
});
test("treatment entry requires a valid sheet reference", () => {
  const d = db();
  assert.throws(() => d.prepare("INSERT INTO treatment_entries(id,sheet_id,category,title,created_by) VALUES('e','missing','Treatments','Recheck','u')").run());
  d.close();
});