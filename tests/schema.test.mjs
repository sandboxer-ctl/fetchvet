import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const migration = readFileSync(new URL("../migrations/0001_initial.sql", import.meta.url), "utf8");

function database() {
  const db = new DatabaseSync(":memory:");
  db.exec(migration);
  return db;
}

test("initial migration creates the core clinical record tables", () => {
  const db = database();
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all().map((row) => row.name);
  for (const name of ["hospitals", "users", "clients", "patients", "visits", "clinical_entries", "medication_orders", "vital_observations", "audit_events"]) {
    assert.ok(tables.includes(name), `missing table: ${name}`);
  }
  db.close();
});

test("visit triage priority rejects unsupported values", () => {
  const db = database();
  db.prepare("INSERT INTO hospitals (id, name) VALUES (?, ?)").run("h1", "Demo Hospital");
  db.prepare("INSERT INTO clients (id, hospital_id, first_name, last_name) VALUES (?, ?, ?, ?)").run("c1", "h1", "Alex", "Example");
  db.prepare("INSERT INTO patients (id, hospital_id, client_id, name, species) VALUES (?, ?, ?, ?, ?)").run("p1", "h1", "c1", "Milo", "Canine");
  assert.throws(() => db.prepare("INSERT INTO visits (id, hospital_id, patient_id, presenting_complaint, triage_priority) VALUES (?, ?, ?, ?, ?)").run("v1", "h1", "p1", "Cough", "immediate"));
  db.close();
});

test("visit records cannot reference a missing patient", () => {
  const db = database();
  db.prepare("INSERT INTO hospitals (id, name) VALUES (?, ?)").run("h1", "Demo Hospital");
  assert.throws(() => db.prepare("INSERT INTO visits (id, hospital_id, patient_id, presenting_complaint, triage_priority) VALUES (?, ?, ?, ?, ?)").run("v1", "h1", "missing", "Cough", "urgent"));
  db.close();
});
