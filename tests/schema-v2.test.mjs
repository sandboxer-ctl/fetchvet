import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const migration1 = readFileSync(new URL("../migrations/0001_treatment_first.sql", import.meta.url), "utf8");
const migration2 = readFileSync(new URL("../migrations/0002_canonical_encounters_and_administration.sql", import.meta.url), "utf8");
function db() {
  const d = new DatabaseSync(":memory:");
  d.exec(migration1);
  d.exec(migration2);
  return d;
}
function seed(d) {
  d.exec("INSERT INTO hospitals(id,name) VALUES ('h1','Hospital One'),('h2','Hospital Two')");
  d.exec("INSERT INTO users(id,hospital_id,email,display_name,role) VALUES ('u1','h1','dvm@one.test','DVM One','veterinarian'),('u2','h2','dvm@two.test','DVM Two','veterinarian')");
  d.exec("INSERT INTO patients(id,hospital_id,pet_name,owner_last_name) VALUES ('p1','h1','Milo','One'),('p2','h2','Luna','Two')");
}

test("canonical migration adds encounter, order, administration and source tables", () => {
  const d = db();
  const names = d.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(x => x.name);
  for (const name of ["patient_encounters","treatment_orders","scheduled_administrations","administration_events","physical_exam_findings","encounter_vitals","diagnostic_orders","diagnostic_results","clinical_sources","encounter_documents","user_sessions","account_recovery_tokens"]) {
    assert.ok(names.includes(name), "missing " + name);
  }
  d.close();
});

test("encounter patient and creator must belong to the same hospital", () => {
  const d = db();
  seed(d);
  assert.throws(() => d.prepare("INSERT INTO patient_encounters(id,hospital_id,patient_id,care_type,created_by) VALUES('e1','h1','p2','inpatient','u1')").run());
  assert.throws(() => d.prepare("INSERT INTO patient_encounters(id,hospital_id,patient_id,care_type,created_by) VALUES('e2','h1','p1','inpatient','u2')").run());
  d.prepare("INSERT INTO patient_encounters(id,hospital_id,patient_id,care_type,created_by) VALUES('e3','h1','p1','inpatient','u1')").run();
  d.close();
});

test("orders and scheduled administrations remain separate records", () => {
  const d = db();
  seed(d);
  d.exec("INSERT INTO patient_encounters(id,hospital_id,patient_id,care_type,created_by) VALUES('e1','h1','p1','inpatient','u1')");
  d.exec("INSERT INTO treatment_orders(id,hospital_id,encounter_id,category,name,frequency,prescribed_by) VALUES('o1','h1','e1','medication','Clinician-entered medication','q6h','u1')");
  d.exec("INSERT INTO scheduled_administrations(id,hospital_id,encounter_id,order_id,scheduled_for,status) VALUES('a1','h1','e1','o1','2026-12-28T12:00:00Z','due')");
  assert.equal(d.prepare("SELECT status FROM treatment_orders WHERE id='o1'").get().status, "active");
  assert.equal(d.prepare("SELECT status FROM scheduled_administrations WHERE id='a1'").get().status, "due");
  d.close();
});

test("administration events are append-only", () => {
  const d = db();
  seed(d);
  d.exec("INSERT INTO patient_encounters(id,hospital_id,patient_id,care_type,created_by) VALUES('e1','h1','p1','inpatient','u1')");
  d.exec("INSERT INTO treatment_orders(id,hospital_id,encounter_id,category,name,frequency,prescribed_by) VALUES('o1','h1','e1','treatment','Recheck','q4h','u1')");
  d.exec("INSERT INTO scheduled_administrations(id,hospital_id,encounter_id,order_id,scheduled_for,status) VALUES('a1','h1','e1','o1','2026-12-28T12:00:00Z','due')");
  d.exec("INSERT INTO administration_events(id,hospital_id,administration_id,event_type,actor_id,reason) VALUES('ev1','h1','a1','held','u1','Patient unavailable')");
  assert.throws(() => d.exec("UPDATE administration_events SET reason='changed' WHERE id='ev1'"));
  assert.throws(() => d.exec("DELETE FROM administration_events WHERE id='ev1'"));
  d.close();
});
