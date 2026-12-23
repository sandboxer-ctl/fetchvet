PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS clients (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT, email TEXT, address TEXT, emergency_contact TEXT, preferred_contact TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS patients (
 id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients(id), name TEXT NOT NULL, species TEXT NOT NULL, breed TEXT, date_of_birth TEXT, sex TEXT, reproductive_status TEXT, weight REAL, color TEXT, microchip TEXT, photo_key TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS visits (
 id TEXT PRIMARY KEY, patient_id TEXT REFERENCES patients(id), patient_name TEXT NOT NULL, species TEXT NOT NULL, client_name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Waiting', urgency TEXT NOT NULL DEFAULT 'Not assessed', presenting_complaint TEXT, owner_reported_history TEXT, assigned_vet TEXT, assigned_technician TEXT, arrival_type TEXT, arrived_at TEXT NOT NULL DEFAULT (datetime('now')), created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS triage_assessments (
 id TEXT PRIMARY KEY, visit_id TEXT NOT NULL REFERENCES visits(id), category TEXT NOT NULL CHECK(category IN ('Emergency','Urgent','Stable-nonurgent')), assessed_by TEXT NOT NULL, assessed_at TEXT NOT NULL DEFAULT (datetime('now')), presenting_concern TEXT, observations TEXT, reassessment_at TEXT, notes TEXT
);
CREATE TABLE IF NOT EXISTS treatment_orders (
 id TEXT PRIMARY KEY, visit_id TEXT NOT NULL REFERENCES visits(id), kind TEXT NOT NULL CHECK(kind IN ('Medication','Procedure','Diagnostic','Task')), title TEXT NOT NULL, clinician_order TEXT, dose TEXT, route TEXT, frequency TEXT, scheduled_at TEXT, duration TEXT, assigned_staff TEXT, ordering_vet TEXT, instructions TEXT, status TEXT NOT NULL DEFAULT 'Ordered' CHECK(status IN ('Ordered','Due','In progress','Completed','Held','Discontinued')), completed_at TEXT, completed_by TEXT, notes TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS vitals (
 id TEXT PRIMARY KEY, visit_id TEXT NOT NULL REFERENCES visits(id), recorded_by TEXT NOT NULL, recorded_at TEXT NOT NULL DEFAULT (datetime('now')), temperature REAL, heart_rate INTEGER, respiratory_rate INTEGER, blood_pressure TEXT, spo2 REAL, weight REAL, pain_score TEXT, observations TEXT
);
CREATE TABLE IF NOT EXISTS handoffs (
 id TEXT PRIMARY KEY, visit_id TEXT NOT NULL REFERENCES visits(id), outgoing_staff TEXT NOT NULL, incoming_staff TEXT NOT NULL, condition_summary TEXT, completed_items TEXT, outstanding_items TEXT, pending_diagnostics TEXT, next_tasks TEXT, handed_off_at TEXT NOT NULL DEFAULT (datetime('now')), acknowledged_at TEXT, acknowledged_by TEXT
);
CREATE TABLE IF NOT EXISTS audit_events (
 id TEXT PRIMARY KEY, visit_id TEXT REFERENCES visits(id), actor_id TEXT NOT NULL, actor_role TEXT NOT NULL, action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, details TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_visits_status ON visits(status);
CREATE INDEX IF NOT EXISTS idx_visits_patient ON visits(patient_id);
CREATE INDEX IF NOT EXISTS idx_orders_visit_status ON treatment_orders(visit_id, status);
CREATE INDEX IF NOT EXISTS idx_vitals_visit_time ON vitals(visit_id, recorded_at);
