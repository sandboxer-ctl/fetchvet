# cageside engineering audit and research log

**Review date:** 2026-12-28  
**Repository:** `sandboxer-ctl/fetchvet`  
**Branch:** `ux/screen-space-audit`  
**Scope:** source review and additive, preview-only engineering work. No production data, production migration, or release was authorized.

## Executive finding

The current branch is a useful interactive prototype, not a production clinical application. The README correctly says records are fictional and browser-local. The Worker exposes preview-only AI draft endpoints protected by a static demo-code cookie. There is a D1 schema migration, but the Worker configuration has no D1 binding and the application does not read or write D1. No actual account authentication, authorization, tenant enforcement, or server-side clinical persistence is in operation.

**Do not enter real client or patient data. Do not use the current preview for patient care.**

## Repository audit

Reviewed the complete tracked tree at the branch head, including the application, Worker, SQL migration, tests, package manifest, Cloudflare config, and GitHub Actions workflows.

| Area | Finding | Risk / action |
|---|---|---|
| Persistence | Patient records, treatment entries, profile, custom templates and custom treatments are written to browser `localStorage`. | Device-bound, mutable client state; no shared chart, backup, server audit or multi-user consistency. |
| Database | Migration 0001 defines hospitals, users, patients, sheets, treatment entries/events, vitals, SOAP, discharge and audit tables. | No D1 binding in `wrangler.jsonc` or `cloudflare.config.ts`; schema is not active application persistence. |
| Authentication | Login calls a preview-only endpoint using shared code `091811`; cookie is a static demo marker. Signup writes profile details locally. | Not authentication. No password verification, account recovery, session store, role enforcement or tenant authorization. |
| Clinical data model | A treatment entry combines the order/task and its current status. Events exist in migration 0001 but the app does not persist them. | Cannot reliably distinguish an order from each scheduled administration and its actual outcome. |
| SOAP data flow | SOAP payload previously omitted weight and physical-exam template/findings; presenting complaint was not explicitly surfaced as a structured source. | Corrected in this branch to send patient weight/unit, complaint, history, medications and physical-exam findings. The Worker prompt now includes those source sections. |
| SOAP Plan | Client-side preview plan can include every entry without representing separate order and administration records. | Must be replaced by canonical order data after persistence is implemented. |
| AI | Worker directly invokes Cloudflare Workers AI Llama 3.3 for SOAP, exam and visit-summary drafts. Structured JSON schema is used. | Useful prototype, but no provider adapter, model evaluation, cost ledger, source IDs, durable approval record or external transcription. |
| Speech | Uses browser `SpeechRecognition` / `webkitSpeechRecognition`. | Support and behavior vary by browser; not reliable as the only clinical transcription path. |
| Dose math | Calculation helpers were embedded in the large React component and accepted loosely parsed values. | Extracted into a deterministic calculation module with explicit unit validation and tests. Calculations remain arithmetic only—not clinical dose validation. |
| Architecture | `src/App.tsx` is approximately 103 KB and `src/styles.css` approximately 122 KB. | Significant coupling and high regression risk; refactor incrementally behind behavior tests. |
| Dependencies | Dependencies are declared as `latest`; no lockfile is tracked. | Non-reproducible dependency resolution. Pin versions and commit a lockfile only after a known-good dependency resolution. |
| Tests | Existing test suite validates only a small portion of the original SQL schema. | Expanded with calculation tests and migration/tenant-isolation/append-only tests. CI result must be checked after the changes. |
| Deployment | Preview workflow installs dependencies and deploys an isolated Cloudflare preview. | Workflow has deployment credentials in GitHub secrets. No production deployment or merge was performed. |

## Implemented in this branch

1. Extracted medication dose/volume arithmetic into `src/services/calculations/medication.js`, with TypeScript declarations. The module rejects missing, non-positive, non-finite, unsupported-unit and malformed concentration inputs. It supports kg/lb, mg/kg, mcg/kg, direct mg/mcg, mg/mL and mcg/mL.
2. Added automated tests for conversions, invalid input, concentration parsing and display rounding.
3. Added a provider interface and Cloudflare Workers AI adapter in `worker/ai/provider.ts`; current drafts now pass through that adapter. This is an extension point, not a claim that OpenAI, Claude or Gemini adapters are implemented.
4. Added additive migration `0002_canonical_encounters_and_administration.sql` for encounters, structured exam findings, encounter vitals, treatment orders, scheduled administrations, append-only administration events, diagnostic orders/results, clinical source records, versioned encounter documents, sessions, recovery tokens and user preferences.
5. Added schema tests for hospital boundary constraints, order/administration separation and append-only administration/source history.
6. Corrected the SOAP and visit-summary requests so patient weight and unit, presenting complaint, owner-reported history, medications and physical-exam findings are included in the source payload. Updated the Worker prompts to use those data in the appropriate sections without turning unaddressed exam fields into normal findings.

**Important:** Migration 0002 is committed as an unapplied migration. It has not been run against a Cloudflare D1 database. The new session and recovery tables are schema groundwork only; there is still no production authentication implementation.

## Research findings and architectural decisions

### AI providers

- **OpenAI:** Official Structured Outputs documentation distinguishes schema-constrained response formatting from function calling. Schema adherence does not remove the need to handle refusals, incomplete responses and business-rule validation. OpenAI transcription docs distinguish completed-file transcription from live microphone transcription; use the file path for uploaded clips and a realtime session only for actual live audio.  
  Sources: https://developers.openai.com/api/docs/guides/structured-outputs and https://developers.openai.com/api/docs/guides/transcription
- **Anthropic Claude:** Structured outputs and strict tool use can constrain extracted objects and tool arguments. Prompt caching can reduce repeated-prefix processing cost/latency, with cache lifetime and pricing dependent on configuration. A schema is not a clinical validator.  
  Sources: https://platform.claude.com/docs/en/build-with-claude/structured-outputs and https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- **Google Gemini:** Gemini Live supports streaming audio and transcription-oriented modes; function calling is a separate mechanism for application-controlled actions. Audio capture and generated documentation should remain separate from record mutation.  
  Sources: https://ai.google.dev/gemini-api/docs and https://docs.cloud.google.com/gemini/platform/models/live-api
- **Cloudflare Workers AI:** It provides managed inference and a Workers-native execution path; AI Gateway adds observability, caching, retries, rate limits and fallback controls. Retain Cloudflare for hosting and data services, but keep provider-specific request formats behind an adapter.  
  Sources: https://developers.cloudflare.com/workers-ai/ and https://developers.cloudflare.com/ai-gateway/

**Decision:** Keep the current Workers AI provider for the preview. Design the next iteration around a provider interface and task-specific model evaluation; do not add multiple paid providers until veterinary transcription/extraction benchmarks show a material accuracy or latency gain. Do not route real patient data to an external model until data-processing terms, retention settings, access controls and consent workflow are reviewed.

### Cloudflare data and security

- D1 is accessed through a Worker binding such as `env.DB`; migrations are versioned SQL files and must be applied explicitly to a known database UUID. D1 has operational limits and is a relational, SQLite-based service; query shape and tenant indexing matter.
- The current project has no D1 binding or database identifier. Creating or applying a remote database without the owner’s account-side confirmation and a target environment would risk mutating the wrong resource.

Sources:
- https://developers.cloudflare.com/d1/reference/migrations/
- https://developers.cloudflare.com/d1/worker-api/d1-database/
- https://developers.cloudflare.com/d1/get-started/
- https://developers.cloudflare.com/d1/platform/limits/

**Decision:** Use D1 for structured encounter, order, administration, audit and identity records after provisioning separate preview and production databases. Use R2 only for binary attachments, not as a substitute for relational clinical state. Use Queues for asynchronous non-interactive tasks after idempotency is designed. Do not introduce Durable Objects unless coordination or strongly serialized per-patient workflows demonstrate a need.

### Veterinary workflow and monitoring

- Instinct Treatment Plan publicly describes a 24-hour treatment sheet, patient status boards, reusable treatment groups, medication/vitals/tasks, and real-time care visibility. This supports prioritizing a visible due/overdue queue, reusable groups and a shared patient board rather than a generic dashboard.
- IDEXX SmartFlow describes patient workflow/status visibility, treatment sheets, templates, medication/diet/fluid calculators and monitoring reminders. These are workflow references, not evidence that a clone of their UI is appropriate.
- AAHA 2024 fluid therapy guidance explicitly emphasizes monitoring during fluid administration and documents different monitoring intervals depending on delivery method. Therefore, prescribed rate, planned bolus/CRI, actual delivered volume and monitoring observations must be separate fields/events—not one text blob.

Sources:
- https://instinct.vet/products/instinct-treatment-plan/
- https://instinct.vet/products/compare/emr-vs-treatment-plan/
- https://software.idexx.com/products/SmartFlow
- https://www.aaha.org/resources/2024-aaha-fluid-therapy-guidelines-for-dogs-and-cats/section-8-fluid-administration-and-monitoring/

### International and cross-sector AI deployments

- **Hong Kong / HKUST:** HKUST's SmartCare/MedDr technology description presents a generalist-specialist collaboration model for intake, triage, consultation support and documentation. It is a university technology-transfer description; it should not be treated as proof of validated autonomous clinical performance.  
  https://atw.hkust.edu.hk/featured-technologies/smartcare-ai-powered-consultation-medical-education-system
- **Japan:** Hyogo Medical University Hospital announced a voice-recognition and generative-AI workflow for transcribing clinical conversations and drafting summaries for records and informed-consent documentation. Kyushu University Hospital's 2026 integrated report describes deployment across departments for documentation, patient explanations, PDF intake, medication information and discharge-summary support. These are workflow lessons, not direct veterinary validation.  
  https://www.hyo-med.ac.jp/en/news/3273/  
  https://www.kyushu-u.ac.jp/f/67646/Integrated_Report_2026_2.pdf
- **China:** DeepRare is a multi-agent rare-disease decision-support research system with specialist tools and traceable evidence. Its reported benchmark results do not establish suitability for veterinary prescribing or autonomous decisions.  
  https://www.nature.com/articles/s41586-025-10097-9
- **Singapore:** National University Hospital reports broad AI deployment, including speech-to-text documentation and voice-to-text handover workflows. This reinforces that AI must be integrated into actual clinical processes and staff training, not bolted on as a standalone chatbot.  
  https://www.nuh.com.sg/about-nuh/innovation
- **South Korea:** Seoul National University Hospital reports development of a Korean medical LLM and related medical-record workflow applications. Institution-reported model accuracy should not be generalized to English veterinary records.  
  https://www.snuh.org/global/en/about/newsView.do?bbs_no=7022
- **United Kingdom:** NHS England's ambient-scribing guidance emphasizes informed use, human review, accuracy, safety and information governance. Its evidence is human-health context and must not be represented as veterinary validation.  
  https://digital.nhs.uk/data-and-information/information-governance/guidance/using-ai-enabled-ambient-scribing-products-in-health-and-care-settings

### Safety and regulatory framing

- NIST AI RMF and its Generative AI Profile provide a lifecycle risk-management framework: identify context and harms, measure performance, govern deployment, monitor and respond.
- FDA's January 2026 Clinical Decision Support Software guidance describes U.S. FDA policy for software functions in the human-health statutory context. It is not a veterinary regulatory determination. Cageside needs a separate legal/regulatory assessment for intended veterinary functions and jurisdictions.

Sources:
- https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence
- https://www.nist.gov/itl/ai-risk-management-framework
- https://www.fda.gov/regulatory-information/search-fda-guidance-documents/clinical-decision-support-software

## Architecture target

1. **Clinical record first:** every encounter is the source of truth; patient demographics persist separately from each encounter.
2. **Orders are not administrations:** a prescription/order has one or more scheduled occurrences; each occurrence has an independent outcome and append-only event history.
3. **Source-linked documentation:** owner statements, clinician dictation, observations, vitals, exam findings, diagnostic results and administrations retain provenance. AI documents only from these sources.
4. **Draft/approval separation:** AI creates drafts. Only an authorized clinician can approve and sign; approval stores version, author, approver and timestamps.
5. **Tenant enforcement:** hospital ID is derived from the authenticated server session, never accepted as a trusted client field. Every query and mutation is tenant-scoped and role-checked.
6. **Provider abstraction:** one interface for structured generation and transcription; adapters for Workers AI, OpenAI, Claude and Gemini only after evaluations and privacy review.
7. **Deterministic clinical math:** calculations and unit conversions are ordinary tested code. AI must not calculate or prescribe.

## Prioritized technical debt register

| Priority | Debt | Next engineering action |
|---|---|---|
| P0 | No real authentication/session verification | Implement a reviewed auth design (managed identity provider or hardened password/session flow), secure cookie, CSRF protection, recovery and revocation. |
| P0 | No D1 binding or server persistence | Provision isolated preview D1; add binding and server-side patient/encounter CRUD with prepared statements and tenant tests. |
| P0 | Demo endpoints and localStorage data | Keep demo-only; remove any path that could imply clinical persistence before server implementation is live. |
| P0 | Orders and administration conflated | Migrate UI to order + scheduled occurrence + event model; retain legacy data read-only during transition. |
| P0 | No real audit trail in UI | Persist actor, time, action, before/after and reason on every clinical mutation. |
| P1 | SOAP provenance and completeness | Include all structured encounter sources, cite source IDs, separate orders from completed administrations, and add clinician approval/versioning. |
| P1 | Browser-only speech recognition | Add recorded-audio transcription service first; evaluate realtime transcription after consent and audio-retention controls exist. |
| P1 | Single large React component | Split by clinical feature in small steps; add integration tests before moving state boundaries. |
| P1 | Unpinned dependencies/no lockfile | Resolve and pin compatible versions, commit lockfile, move CI to `npm ci`. |
| P1 | No real device smoke tests | Add Playwright device viewport suite and conduct hands-on iPhone/iPad tests before release. |
| P2 | No measured AI quality/cost evaluation | Create veterinarian-reviewed benchmark set; measure unsupported facts, omission, dose transcription, route/frequency and latency. |
| P2 | No offline conflict model | Design explicit offline read/cache and queued-write conflict handling only after server record IDs and audit events are authoritative. |

## Not implemented / blockers

- No D1 database was provisioned or bound; migration 0002 is not applied.
- No secure production authentication, role authorization, account recovery or tenant-protected API exists yet.
- No real clinical data migration was attempted.
- No OpenAI, Claude or Gemini integration was enabled; no provider credentials were supplied or requested.
- No external speech transcription integration was enabled.
- No veterinarian-reviewed AI evaluation dataset exists yet.
- No pricing or per-encounter cost comparison was completed; provider/model pricing changes and must be evaluated against current official pricing and measured token/audio usage before provider selection.
- No browser-based visual smoke test or hands-on iPhone/iPad test is claimed.
- No production merge, deployment, or data migration was performed.

## Release gate

The preview remains a fictional-data prototype until all P0 items are implemented and independently tested, D1 backup/restore is demonstrated, tenant isolation and security review pass, AI evaluation thresholds are approved by veterinary reviewers, and the owner explicitly authorizes production release.


## Veterinary workflow research addendum — 2026-12-29

This addendum was completed before the latest UI changes.

### Primary sources reviewed

- **University of Rochester Medical Center — DCM Treatment Sheet:** a paper sheet organized around treatment instructions and dated/time-based administration columns; the person administering documents the actual time and initials. This is a strong reference for the fixed time-axis / pinned-order-row pattern.  
  https://www.urmc.rochester.edu/MediaLibraries/URMCMedia/animal-resource/documents/DCM-Treatment-Sheet.pdf
- **University of Illinois Veterinary Teaching Hospital — Instinct FAQ and weekly updates:** the hospital transitioned Small Animal ICU/IMC paper flow sheets to Instinct but explicitly retained a separate controlled-drug administration record (the “Purple Sheet”) with witness documentation. The lesson is that a general treatment-sheet completion marker is not a substitute for regulated drug accountability.  
  https://answers.uillinois.edu/illinois.vetmedvth/page.php?id=135185  
  https://answers.uillinois.edu/illinois.vetmedvth/news.php?id=13417
- **University of Illinois / ASCM University training materials:** their staff workflow material describes creating SmartFlow treatment flow sheets from clinician orders, using templates, and ensuring the doctor reviews/signs the sheet.  
  https://vetsurgerytechnician.com/outpatient/  
  https://vetsurgerytechnician.com/patient-care-technician-assistant/
- **AAHA 2024 Fluid Therapy Guidelines — Section 8:** the method of delivery, volume, duration and monitoring availability all matter. Pump/buretrol and syringe-pump delivery call for total-volume-infused documentation at 2–4-hour intervals; gravity delivery needs more frequent checks.  
  https://www.aaha.org/resources/2024-aaha-fluid-therapy-guidelines-for-dogs-and-cats/section-8-fluid-administration-and-monitoring/
- **Today's Veterinary Practice — Fluid Therapy in Hospitalized Patients:** fluid plans must distinguish deficit replacement, maintenance and ongoing losses, with reassessment and monitoring.  
  https://todaysveterinarypractice.com/internal-medicine/fluid-therapy-in-hospitalized-patients-electrolyte-abnormalities-and-fluid-balance/  
  https://todaysveterinarypractice.com/internal-medicine/fluid-therapy-patient-assessment-and-fluid-choices/
- **Clinician's Brief — Monitoring IV Fluid Therapy:** emphasizes veterinary nursing assessment and monitoring as core responsibilities during IV fluid treatment.  
  https://www.cliniciansbrief.com/article/monitoring-iv-fluid-therapy
- **Merck Veterinary Manual — Evaluation and Initial Treatment of Dog and Cat Emergencies:** supports monitoring fluid balance, glucose, electrolytes, oxygenation, mentation, blood pressure, heart rate/rhythm and renal/digestive function in critically ill patients.  
  https://www.merckvetmanual.com/special-pet-topics/emergencies/evaluation-and-initial-treatment-of-dog-and-cat-emergencies
- **AVMA — Veterinary prescription drug guidance:** documents treatment date, drug name/active ingredient, quantity, strength where relevant, dose, duration, route, cautions and veterinarian/client details; state and federal requirements may vary.  
  https://avma.org/resources-tools/avma-policies/guidelines-veterinary-prescription-drugs
- **AAVSB — Model Regulations: Medical Recordkeeping (2026):** the model recordkeeping document includes patient identity, date/time, identity of clinicians and record authors, reason for visit, history, examination, diagnostic information, treatment plans, prescription details and prescribing veterinarian; it specifically calls out AI use in the record. It is a model document, not automatically the law in every state.  
  https://www.aavsb.org/wp-content/uploads/2026/03/9_Medical-Recordkeeping_Model-Documents_2026.pdf
- **Shepherd public workflow and help content:** its product material emphasizes a connected visit record, scan-friendly vitals/history/medications, templates, digital whiteboard and clinician-reviewed AI transcription. This is product marketing and help documentation, not independent validation.  
  https://www.shepherd.vet/product/practice-management  
  https://www.shepherd.vet/features/  
  https://help.shepherd.vet/en/articles/4495695-comprehensive-soap-overview
- **Plumb's public product information:** Plumb's describes maintained veterinary drug monographs, dosing, precautions, contraindications, adverse effects, preparation/administration guidance and compatibility information. Individual monographs are subscription material and were not accessed.  
  https://instinct.vet/products/plumbs/
- **VIN:** direct VIN pages were blocked from automated retrieval. No claim is made that private VIN discussions or subscriber content were reviewed. VIN should be used through a licensed clinician's own account for a later human-led clinical reference review.
- **AVMA Principles of Veterinary Medical Ethics:** veterinary records are integral to care, confidential and subject to practice/state/federal retention requirements.  
  https://avma.org/resources-tools/avma-policies/principles-veterinary-medical-ethics-avma

### Video material reviewed

- **Nashville Veterinary Specialists — The Veterinary Technician's Role in the Treatment of Critical Patients:** an ER/ICU patient-care manager and ICU staff trainer discuss technician responsibilities in critical-patient care.  
  https://www.youtube.com/watch?v=YcwJ3L20DPg
- **Vet-Tech Bites — CRI Calculations, adding medications to IV fluid bags:** useful for understanding why fluid bags and medication additives need distinct order details and calculation review; not used as a dosing authority.  
  https://www.youtube.com/watch?v=fptBXXAS3sk
- **Southeast Veterinary Neurology — ICU care walkthrough:** demonstrates the breadth of ongoing inpatient care (medications, vitals, scheduled walks, physical therapy and monitoring).  
  https://www.youtube.com/watch?v=2OAUoer7jNw

### Resulting product decisions

1. Use a **fixed horizontal time axis with treatment orders pinned in the left column**. The time axis remains visible during scroll. A due item is an actionable count tile; completion changes it to a subdued check.
2. Preserve the difference between an order, an actual administration and monitoring observation. The present UI timeline is still a prototype view over legacy localStorage entries; do not mistake its due tile for a fully persisted per-occurrence administration record.
3. Give each medication/vial its own dose, route, frequency, start/duration, prescriber and administration events. A repeated q4h order must eventually generate separate scheduled administrations rather than one status for the entire order.
4. Give IV fluids explicit fluid type, delivery mode (continuous IV, CRI, bolus or SC), rate/volume, route, start/end condition and monitoring frequency. The selector is a list of common fluids, not a recommendation.
5. Use a separate controlled-drug witness workflow when applicable; the generic treatment completion tile is insufficient.
6. On exam recording completion, create a draft/record event and a linked treatment-sheet exam entry. AI transcription/structuring is not equivalent to an exam performed or signed by a DVM; only the DVM may approve the exam record.
7. Keep SOAP Objective limited to recorded vitals and explicitly documented clinician findings/results. The Plan should be concise and grounded in clinician dictation and explicit orders.
8. Apply a selected visit-summary template as an output structure, not as a source of clinical facts. AI must fill only documented details and omit unsupported placeholders.

### Scope and access limitations

- VIN subscriber content could not be retrieved by automated research.
- Plumb's individual monographs require subscription access; only public product information was reviewed.
- Public YouTube descriptions were reviewed; no claim is made that every video frame or complete transcript was independently analyzed.
- Product pages from Shepherd/Instinct describe vendor workflows and must not be interpreted as independent proof of safety or clinical outcomes.


## Main-branch re-audit — 2026-12-29

**Scope:** Re-read the current main-branch application, stylesheet, Worker, provider adapter, migrations, tests, package manifest, Vite/Cloudflare configuration, preview workflow, README, and existing engineering notes. This is a source audit, not a claim of visual browser QA or production security certification.

### Current codebase measurements

| Area | Current finding | Impact |
|---|---|---|
| React application | src/App.tsx is about 129 KB / 145 physical lines, with roughly 138 useState calls, 19 effects, and the majority of page rendering and workflow logic in one component. | High coupling; regressions are difficult to isolate and component-level testing is limited. |
| CSS | src/styles.css is about 281 KB / 5,500 lines, with roughly 4,900 !important declarations and multiple generations of patient-card and typography overrides. | The cascade is difficult to reason about; a local visual fix can unexpectedly change another page. |
| Browser persistence | Patient records, templates, and user preferences are stored in localStorage. | Device-local demo state only; not a shared or durable clinical record. |
| Worker persistence | Env exposes an optional DB binding, but the Worker has no D1 queries or clinical CRUD routes. Cloudflare configuration does not bind D1. | The SQL migrations are not active application persistence. |
| Authentication | Preview login checks a shared demo code and issues a static demo cookie. Account creation is local-only. | Neither is real authentication or authorization; suitable only for a fictional preview. |
| AI | Three preview-only draft endpoints use the Workers AI provider adapter. | Draft generation is available, but no durable source provenance, approval ledger, or clinical evaluation gate exists. |
| Dependencies | package.json uses floating latest tags; no package lock is tracked. | Builds are not dependency-reproducible. |
| CI | The preview workflow previously ran the build only. | Automated tests could fail without blocking deployment. |
| Browser QA | No automated browser interaction suite or verified iOS Safari screenshot run is present in this audit. | Layout and touch behavior still require device-level verification. |

### Research translated into product and engineering rules

- DoorDash's design practice emphasizes a shared design system and reusable, coherent components. cageside should have one patient-card contract, one button system, and shared spacing/type tokens—not competing per-screen versions.
- Uber's rider-app architecture emphasizes reliability of core flows, isolation of optional capabilities, and separation of view logic, data flow, and routing. In cageside, opening a patient, viewing the treatment sheet, and recording a treatment must remain dependable even if AI or dictation is unavailable.
- Instinct and SmartFlow emphasize a real-time patient overview, care status, treatment visibility, and point-of-care documentation. The whiteboard and treatment sheet should share a patient identity model and consistent due/overdue/completed semantics.
- Apple recommends keeping primary actions easy to reach, limiting visible controls, preserving context, and providing consistent feedback. This supports a mobile-first, bottom-reachable workflow with predictable patient navigation.
- React recommends extracting custom Hooks for reusable external synchronization and keeping them focused. The present monolithic component is a clear candidate for incremental extraction, but a high-risk wholesale rewrite is not justified without behavior tests.

### Changes made during this re-audit

1. Removed a duplicate 30-second active-time interval from App.tsx. Only one interval remains.
2. Extracted phone formatting, weight conversion, age calculation, and treatment-time parsing/formatting into src/services/clinicalFormatting.js with TypeScript declarations.
3. Made malformed treatment times return an invalid result rather than silently substituting the current hour. New treatment creation now stops and asks for a valid scheduled hour.
4. Corrected calendar-age calculation at month ends and added deterministic unit tests for age boundaries, weight conversion, phone formatting, and hourly scheduling.
5. Removed the unused Google Fonts network import; the interface uses the specified Arial stack while the cageside wordmark retains its separate display font.
6. Updated the preview workflow to run npm test after the TypeScript/Vite build and before deployment.
7. Rewrote README preview and release-gate documentation to accurately describe the local demo, shared demo cookie, inactive D1 schema, AI draft limitations, and prohibition on real patient data.

### Remaining prioritized work

**P0 — before any real clinical data**
- Implement server-side authentication, sessions, authorization, and hospital-scoped access.
- Bind D1 and implement validated, tenant-scoped clinical CRUD with audit events and recovery.
- Implement conflict-safe editing and immutable administration events; never equate an order or scheduled task with a confirmed administration.
- Establish a veterinarian-reviewed AI benchmark and source-linked approval workflow.
- Complete privacy, consent, retention, security, and legal review.

**P1 — before calling the preview a polished product**
- Split App.tsx incrementally into focused screens, shared components, and domain hooks, preserving behavior with tests.
- Replace accumulated CSS overrides with design tokens and component-scoped styles in stages; start with patient cards, typography, controls, and navigation.
- Pin exact dependency versions and commit a lockfile.
- Add browser tests for patient creation/editing, card expansion, navigation, treatment scheduling, completion/hold/skip, SOAP review, and settings persistence.
- Verify the same critical workflows on iPhone Safari and iPadOS, including keyboard appearance, safe areas, orientation, touch targets, offline/slow network, and repeated taps.
- Measure real interaction responsiveness; use INP ≤200 ms at the 75th percentile as the target for good responsiveness.

**P2 — after the core is stable**
- Extract and test dictation lifecycle handling, add explicit microphone start/stop/error states, and prevent simultaneous recognizers from interfering.
- Add structured error reporting and preview-only telemetry without collecting clinical content.
- Add visual regression coverage for the patient card, treatment sheet, and bottom navigation.

### Verification status

The helper module and tests have been added, and the preview workflow has been updated to run them. The resulting build, tests, and deployment must be confirmed from the latest GitHub Actions run before the preview is shared. No production deployment, D1 migration, real-data integration, or production authentication has been performed. No claim of visual inspection is made.


### Additional veterinary workflow research — 2026-12-29

Public product documentation reviewed:
- ScribbleVet: https://instinct.vet/products/scribblevet/
- CoVet: https://co.vet/ and https://co.vet/veterinary-ai-scribe/
- Digitail: https://digitail.com/
- AAHA 2024 Fluid Therapy Guidelines, Section 8: https://www.aaha.org/resources/2024-aaha-fluid-therapy-guidelines-for-dogs-and-cats/section-8-fluid-administration-and-monitoring/

Findings translated into cageside requirements:

- Veterinary scribe workflows should be consent-aware, preserve source context, produce editable drafts, and require clinician review before saving or sharing. ScribbleVet explicitly describes recording with client consent, generating structured SOAP notes, then reviewing/editing/saving; CoVet describes capture, generate, export, customizable templates, and multi-role workflow. These are product descriptions, not independent accuracy evidence.
- AI output should be traceable to the underlying transcript, observations, vitals, orders, and clinician-entered assessment. Corrections should remain explicit; AI must not silently change the source record.
- Veterinary treatment software should connect treatment sheets, patient status, monitoring, and handoffs while retaining the difference between a prescription, a due task, and a documented administration.
- AAHA's fluid-monitoring guidance emphasizes that monitoring intensity depends on patient risk and delivery method. For high-risk patients it describes at-least-every-two-hour monitoring, serial weight, respiratory-rate checks, intake/output, and observation for edema. cageside should support clinician-defined monitoring schedules and visible reminders; it must not auto-prescribe a universal interval or fluid rate.
- Client-facing recaps should be generated from reviewed clinical source information and reviewed before sending. A client summary must not turn an order into a completed treatment or invent home-care instructions.

### Settings-page cleanup

The old account-settings popup is now removed from the application. User profile, weight units, templates, specialties, and custom-treatment creation are handled on the SETTINGS page. Custom-treatment creation was moved rather than discarded, so saved custom treatments remain available to the treatment-entry selector. Password changes remain explicitly unavailable in the preview.

### Latest verification

The latest main-branch preview workflow run for commit 8a15d0998e8e98f72cfd8a09d0b6259ad56aeb15 completed successfully: TypeScript/Vite build passed, all 21 automated tests passed, and the isolated Cloudflare preview deployment succeeded. This verifies build, unit/schema tests, and deployment only; it does not constitute browser visual QA, iPhone Safari testing, security certification, or production readiness.


## Main-branch structural audit — 2026-12-31

### Confirmed repository findings

Measured directly from the repository at the audit baseline:

- `src/styles.css`: 366,320 bytes, 5,604 lines, approximately 6,688 `!important` declarations.
- `src/App.tsx`: 105,579 bytes in 110 source lines, with a large concentration of state and workflow logic in one component.
- `package.json`: all direct dependencies use floating `latest` versions; no lockfile is committed.
- The preview application persists demo patient records and user preferences in browser localStorage.
- The D1 schema migrations exist, but the README confirms that the Worker does not yet bind D1 or expose clinical CRUD endpoints.
- The preview authentication and AI endpoints are explicitly demo-only. The application is not approved for real patient/client data or clinical use.

### Confirmed visual regression causes

1. A broad selector, `body .page button:not(...)`, applied the same gradient, border, shadow, font, minimum height, and padding to nearly every page button. This overrode the component-level distinction between primary and secondary actions.
2. The footer had a 24px direct-child SVG rule followed by a later descendant SVG rule setting the same icons to 17px. The later rule won.
3. Non-treatment patient cards were rendered inside `.panel.glass` while using `position: fixed`. The panel uses `backdrop-filter`. WebKit documents that `backdrop-filter` establishes a containing block for fixed-position descendants, so the card was not reliably viewport-fixed.
4. The stylesheet compensated for the card's out-of-flow positioning with a fixed 118px panel padding. This remains a legacy layout reservation and should be replaced with measured sizing as part of the broader layout refactor.

### Changes made on `repair/cageside-layout-foundation`

- Non-treatment patient cards now render through a React portal attached to `document.body`, outside the blurred panel containing block.
- The patient page panel still recognizes a small placeholder marker so existing content spacing is retained during this first safe positioning correction.
- The card stacking level is below modal overlays and below the fixed header/navigation layers.
- The broad page-wide button styling rule was removed. Existing explicit `.primary`, `.secondary`, selected-control, and icon-control styles now own their appearance.
- The contradictory 17px footer icon override was removed; the intended 24px direct SVG sizing remains.
- Added `tests/layout-contract.test.mjs` to prevent reintroducing these three regressions.

### Research basis

- [WebKit bug 215256 — backdrop-filter establishes a containing block for fixed descendants](https://bugs.webkit.org/show_bug.cgi?id=215256). The issue was resolved as expected behavior, not a browser defect.
- [MDN — CSS specificity and !important](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Specificity). Prefer component-owned declarations and avoid using !important to wage specificity conflicts.
- [MDN — CSS cascade layers](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Cascade_layers). Use explicit ownership/layers rather than accumulating overrides.
- [React — Scaling up with reducer and context](https://react.dev/learn/scaling-up-with-reducer-and-context). Consolidate related state transitions and separate provider logic from presentation as the app grows.
- [IDEXX SmartFlow](https://software.idexx.com/products/SmartFlow). Its product workflow highlights treatment sheets, patient status, and visibility across care teams.
- [Instinct Treatment Plan](https://instinct.vet/products/instinct-treatment-plan/). Its product workflow highlights real-time patient boards, care status, overdue tasks, and upcoming treatments.

### Remaining work and release gates

This branch is an initial structural repair, not a completed application-wide refactor. Still required:

1. Run CI build and all tests on the branch.
2. Verify the portal positioning and all button variants with screenshot-based visual regression at phone and tablet sizes.
3. Test actual iOS Safari/iPadOS Safari, including scrolling, safe areas, keyboard, modal overlays, and viewport resizing.
4. Replace the fixed 118px reservation with a measured patient-card slot after visual QA confirms the final card dimensions.
5. Break the monolithic app component into page and state modules in small, behavior-preserving steps.
6. Pin dependencies and commit a reproducible lockfile.
7. Complete server authentication, tenant isolation, durable clinical persistence, concurrency, audit history, AI-source traceability, and security review before any real clinical data is used.

No production deployment was performed. Passing build/tests alone is not visual or clinical validation.
