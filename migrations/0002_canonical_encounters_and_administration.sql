PRAGMA foreign_keys=ON;

-- Canonical encounter, order and administration model. This migration is additive:
-- legacy preview tables remain readable until an explicit data migration is reviewed.
ALTER TABLE users ADD COLUMN password_hash TEXT;
ALTER TABLE users ADD COLUMN password_changed_at TEXT;
ALTER TABLE users ADD COLUMN created_at TEXT NOT NULL DEFAULT '1970-01-01 00:00:00';
ALTER TABLE users ADD COLUMN updated_at TEXT NOT NULL DEFAULT '1970-01-01 00:00:00';
UPDATE users SET created_at=CURRENT_TIMESTAMP, updated_at=CURRENT_TIMESTAMP WHERE created_at='1970-01-01 00:00:00';
ALTER TABLE patients ADD COLUMN patient_id_label TEXT;
ALTER TABLE patients ADD COLUMN date_of_birth TEXT;
ALTER TABLE patients ADD COLUMN age_estimated INTEGER NOT NULL DEFAULT 0 CHECK(age_estimated IN (0,1));
ALTER TABLE patients ADD COLUMN color TEXT;
ALTER TABLE patients ADD COLUMN owner_phone TEXT;
ALTER TABLE patients ADD COLUMN owner_email TEXT;
ALTER TABLE patients ADD COLUMN patient_belongings TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_id_hospital ON users(id,hospital_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_patients_id_hospital ON patients(id,hospital_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_sheets_id_hospital ON treatment_sheets(id,hospital_id);

CREATE TABLE IF NOT EXISTS user_sessions (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  last_seen_at TEXT,
  user_agent_hash TEXT,
  FOREIGN KEY(user_id,hospital_id) REFERENCES users(id,hospital_id)
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_expiry ON user_sessions(user_id,expires_at);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON user_sessions(token_hash);

CREATE TABLE IF NOT EXISTS account_recovery_tokens (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  FOREIGN KEY(user_id,hospital_id) REFERENCES users(id,hospital_id)
);
CREATE INDEX IF NOT EXISTS idx_recovery_user_expiry ON account_recovery_tokens(user_id,expires_at);

CREATE TABLE IF NOT EXISTS patient_encounters (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  encounter_number TEXT,
  care_type TEXT NOT NULL CHECK(care_type IN ('outpatient','inpatient','medical_boarding','other')),
  flow_status TEXT NOT NULL DEFAULT 'checked_in',
  presenting_complaint TEXT,
  owner_reported_history TEXT,
  current_medications TEXT,
  recent_medical_history TEXT,
  cpr_status TEXT NOT NULL DEFAULT 'not_established' CHECK(cpr_status IN ('cpr','dnr','not_established')),
  location TEXT,
  priority TEXT NOT NULL DEFAULT 'routine' CHECK(priority IN ('routine','critical')),
  opened_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  closed_at TEXT,
  created_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(patient_id,hospital_id) REFERENCES patients(id,hospital_id),
  FOREIGN KEY(created_by,hospital_id) REFERENCES users(id,hospital_id),
  UNIQUE(id,hospital_id)
);
CREATE INDEX IF NOT EXISTS idx_encounters_hospital_open ON patient_encounters(hospital_id,closed_at,opened_at);
CREATE INDEX IF NOT EXISTS idx_encounters_patient ON patient_encounters(patient_id,opened_at);

CREATE TABLE IF NOT EXISTS physical_exam_findings (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL,
  encounter_id TEXT NOT NULL,
  system TEXT NOT NULL,
  finding TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'documented' CHECK(status IN ('documented','not_documented','unable_to_assess')),
  source_id TEXT,
  recorded_by TEXT NOT NULL,
  recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(encounter_id,hospital_id) REFERENCES patient_encounters(id,hospital_id),
  FOREIGN KEY(recorded_by,hospital_id) REFERENCES users(id,hospital_id),
  UNIQUE(id,hospital_id)
);
CREATE INDEX IF NOT EXISTS idx_exam_encounter_time ON physical_exam_findings(encounter_id,recorded_at);

CREATE TABLE IF NOT EXISTS encounter_vitals (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL,
  encounter_id TEXT NOT NULL,
  metric TEXT NOT NULL,
  value REAL,
  text_value TEXT,
  unit TEXT,
  method TEXT,
  observed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  recorded_by TEXT NOT NULL,
  source_id TEXT,
  FOREIGN KEY(encounter_id,hospital_id) REFERENCES patient_encounters(id,hospital_id),
  FOREIGN KEY(recorded_by,hospital_id) REFERENCES users(id,hospital_id),
  UNIQUE(id,hospital_id)
);
CREATE INDEX IF NOT EXISTS idx_encounter_vitals_time ON encounter_vitals(encounter_id,observed_at);

CREATE TABLE IF NOT EXISTS treatment_orders (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL,
  encounter_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('medication','fluid','treatment','monitoring','appetite','elimination','other')),
  name TEXT NOT NULL,
  dose_value REAL,
  dose_unit TEXT,
  route TEXT,
  frequency TEXT NOT NULL,
  start_at TEXT,
  duration_text TEXT,
  end_condition TEXT,
  instructions TEXT,
  prescribed_weight_kg REAL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('draft','active','held','discontinued','cancelled')),
  prescribed_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(encounter_id,hospital_id) REFERENCES patient_encounters(id,hospital_id),
  FOREIGN KEY(prescribed_by,hospital_id) REFERENCES users(id,hospital_id),
  UNIQUE(id,hospital_id)
);
CREATE INDEX IF NOT EXISTS idx_orders_encounter_status ON treatment_orders(encounter_id,status,created_at);

CREATE TABLE IF NOT EXISTS scheduled_administrations (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL,
  encounter_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  scheduled_for TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','due','overdue','completed','held','skipped','not_completed','discontinued')),
  due_note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(encounter_id,hospital_id) REFERENCES patient_encounters(id,hospital_id),
  FOREIGN KEY(order_id,hospital_id) REFERENCES treatment_orders(id,hospital_id),
  UNIQUE(id,hospital_id)
);
CREATE INDEX IF NOT EXISTS idx_admin_due ON scheduled_administrations(hospital_id,status,scheduled_for);
CREATE INDEX IF NOT EXISTS idx_admin_order ON scheduled_administrations(order_id,scheduled_for);

CREATE TABLE IF NOT EXISTS administration_events (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL,
  administration_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK(event_type IN ('completed','held','skipped','not_completed','reopened','discontinued','note_added')),
  occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actor_id TEXT NOT NULL,
  reason TEXT,
  actual_dose_value REAL,
  actual_dose_unit TEXT,
  actual_volume_ml REAL,
  delivered_volume_ml REAL,
  note TEXT,
  FOREIGN KEY(administration_id,hospital_id) REFERENCES scheduled_administrations(id,hospital_id),
  FOREIGN KEY(actor_id,hospital_id) REFERENCES users(id,hospital_id),
  UNIQUE(id,hospital_id)
);
CREATE INDEX IF NOT EXISTS idx_admin_events_history ON administration_events(administration_id,occurred_at);

CREATE TABLE IF NOT EXISTS diagnostic_orders (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL,
  encounter_id TEXT NOT NULL,
  test_name TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'routine' CHECK(priority IN ('routine','urgent','stat')),
  status TEXT NOT NULL DEFAULT 'ordered' CHECK(status IN ('ordered','collected','in_progress','resulted','cancelled')),
  ordered_by TEXT NOT NULL,
  ordered_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(encounter_id,hospital_id) REFERENCES patient_encounters(id,hospital_id),
  FOREIGN KEY(ordered_by,hospital_id) REFERENCES users(id,hospital_id),
  UNIQUE(id,hospital_id)
);
CREATE INDEX IF NOT EXISTS idx_diagnostics_encounter ON diagnostic_orders(encounter_id,status,ordered_at);

CREATE TABLE IF NOT EXISTS diagnostic_results (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL,
  diagnostic_order_id TEXT NOT NULL,
  result_text TEXT NOT NULL,
  abnormal_flag TEXT CHECK(abnormal_flag IN ('normal','abnormal','critical','unknown')),
  source_reference TEXT,
  resulted_by TEXT NOT NULL,
  resulted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(diagnostic_order_id,hospital_id) REFERENCES diagnostic_orders(id,hospital_id),
  FOREIGN KEY(resulted_by,hospital_id) REFERENCES users(id,hospital_id),
  UNIQUE(id,hospital_id)
);
CREATE INDEX IF NOT EXISTS idx_diagnostic_results_order ON diagnostic_results(diagnostic_order_id,resulted_at);

CREATE TABLE IF NOT EXISTS clinical_sources (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL,
  encounter_id TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK(source_type IN ('owner_report','clinician_dictation','clinician_observation','vital','physical_exam','diagnostic_result','administration','existing_note','ai_draft')),
  content TEXT NOT NULL,
  captured_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  captured_by TEXT,
  source_metadata_json TEXT,
  FOREIGN KEY(encounter_id,hospital_id) REFERENCES patient_encounters(id,hospital_id),
  FOREIGN KEY(captured_by,hospital_id) REFERENCES users(id,hospital_id),
  UNIQUE(id,hospital_id)
);
CREATE INDEX IF NOT EXISTS idx_clinical_sources_encounter ON clinical_sources(encounter_id,captured_at);

CREATE TABLE IF NOT EXISTS encounter_documents (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL,
  encounter_id TEXT NOT NULL,
  document_type TEXT NOT NULL CHECK(document_type IN ('soap','visit_summary','scribe_transcript','physical_exam')),
  version INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','approved','superseded')),
  body_json TEXT NOT NULL,
  generated_by_ai INTEGER NOT NULL DEFAULT 0 CHECK(generated_by_ai IN (0,1)),
  source_ids_json TEXT NOT NULL DEFAULT '[]',
  authored_by TEXT NOT NULL,
  approved_by TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  approved_at TEXT,
  FOREIGN KEY(encounter_id,hospital_id) REFERENCES patient_encounters(id,hospital_id),
  FOREIGN KEY(authored_by,hospital_id) REFERENCES users(id,hospital_id),
  FOREIGN KEY(approved_by,hospital_id) REFERENCES users(id,hospital_id),
  UNIQUE(encounter_id,document_type,version),
  UNIQUE(id,hospital_id)
);
CREATE INDEX IF NOT EXISTS idx_documents_encounter ON encounter_documents(encounter_id,document_type,version);

CREATE TABLE IF NOT EXISTS user_preferences (
  hospital_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  preference_key TEXT NOT NULL,
  preference_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(user_id,preference_key),
  FOREIGN KEY(user_id,hospital_id) REFERENCES users(id,hospital_id)
);

-- Append-only clinical event/source history: application writes new events instead of editing old events.
CREATE TRIGGER IF NOT EXISTS trg_admin_events_no_update
BEFORE UPDATE ON administration_events BEGIN SELECT RAISE(ABORT,'administration events are append-only'); END;
CREATE TRIGGER IF NOT EXISTS trg_admin_events_no_delete
BEFORE DELETE ON administration_events BEGIN SELECT RAISE(ABORT,'administration events are append-only'); END;
CREATE TRIGGER IF NOT EXISTS trg_clinical_sources_no_update
BEFORE UPDATE ON clinical_sources BEGIN SELECT RAISE(ABORT,'clinical sources are append-only'); END;
CREATE TRIGGER IF NOT EXISTS trg_clinical_sources_no_delete
BEFORE DELETE ON clinical_sources BEGIN SELECT RAISE(ABORT,'clinical sources are append-only'); END;
