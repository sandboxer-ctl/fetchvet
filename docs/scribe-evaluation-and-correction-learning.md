# Cageside scribe evaluation and correction-learning plan

Status: design and synthetic benchmark only. No real patient recordings or records are included. This document does not claim that the current model has been fine-tuned.

## Objective

Improve the veterinary scribe by measuring whether it faithfully converts clinician-provided source material into editable documentation. Optimize for clinical fidelity and time saved, not for longer or more polished prose.

## Required workflow

1. Capture source audio or typed dictation only after the clinic's consent workflow is complete.
2. Preserve the original audio/transcript as an immutable source with timestamps and speaker labels when available.
3. Generate a structured draft with source references for each extracted fact.
4. Show the clinician the draft beside its source; allow direct correction and rejection.
5. Record the accepted version separately from the generated version, including reviewer, timestamp, changed fields and reason where practical.
6. Use corrections for evaluation first. Do not automatically train on an edit or silently apply it to another patient's record.
7. Only after a veterinary reviewer approves a de-identified dataset and its data-use terms, consider supervised fine-tuning or preference optimization.

## Clinical safety invariants

- Never infer normal findings from silence or omitted exam systems.
- Preserve negation, uncertainty, laterality, anatomy, units, decimal precision, medication name, concentration, dose, route and frequency.
- Keep owner-reported history separate from clinician-observed findings.
- Keep orders separate from scheduled administrations and confirmed administrations.
- Never claim a treatment was given because it was ordered or scheduled.
- Do not calculate or recommend a dose, fluid rate, diagnosis or treatment plan.
- Do not invent a client discussion, consent, prognosis, discharge instruction or follow-up.
- If the source is ambiguous, flag it for clinician clarification rather than choosing the most likely interpretation.
- AI output remains a draft until an authorized veterinarian reviews and approves it.

## Benchmark design

Create a veterinarian-reviewed test set with at least 100 short examples before model selection and at least 300 varied examples before any fine-tuning decision. Include:
- emergency and urgent-care dictation, including noisy and interrupted speech;
- common veterinary drug names and sound-alike errors;
- numbers, decimal points, concentrations, units and dose expressions;
- negation and uncertainty;
- laterality and anatomic locations;
- owner statements versus clinician findings;
- incomplete examinations and missing data;
- orders versus completed administrations;
- fluids, CRIs, boluses and monitoring intervals;
- multi-speaker and multi-patient edge cases;
- client-facing summaries versus clinician-facing SOAP notes.

Keep a held-out test set that is never used for prompt tuning or training. Split by encounter, not by sentence, to prevent near-duplicate leakage.

## Scoring rubric

Veterinary reviewers score each output against the source, not against stylistic preference.

| Dimension | What to measure | Critical failure examples |
|---|---|---|
| Factual precision | Unsupported statements per note | Invented diagnosis, normal finding or client consent |
| Clinical completeness | Required source facts retained | Omitted allergy, dose, route, frequency or abnormal finding |
| Medication fidelity | Exact drug, strength, dose, route, frequency and units | Drug substitution, decimal shift, unit conversion error |
| Negation fidelity | Positive/negative/uncertain polarity preserved | "No vomiting" becomes "vomiting" |
| Provenance | Subjective, objective, assessment and plan correctly sourced | Owner report presented as clinician observation |
| Administration fidelity | Order, due task and completed administration distinguished | Ordered medication described as administered |
| Structure | Correct fields and schema | Assessment fabricated from findings |
| Review burden | Clinician edits and time-to-approval | Repeated correction of the same class of error |

Report exact-match rates for medication entities and numeric expressions, unsupported-fact rate, omission rate, critical-error rate, reviewer edit distance, median review time and clinician acceptance rate. Report results by category and model; do not hide critical errors inside an average score.

## Correction taxonomy

Every reviewed edit should be classifiable as one or more of:
- transcription: word or phrase misheard;
- entity: drug, test, anatomy or species misidentified;
- numeric: dose, decimal, unit, vital or time incorrect;
- polarity: negation or uncertainty lost;
- attribution: owner versus clinician speaker misattributed;
- omission: source fact missing;
- hallucination: unsupported fact added;
- structure: correct fact in wrong SOAP section;
- status: order confused with administration;
- style: wording changed without changing clinical meaning.

Track both the original generated text and the clinician-approved text. A correction is evidence for evaluation, not automatically a global rule.

## Prompt and model iteration

1. Establish a frozen baseline using the current Workers AI provider and current prompts.
2. Run the same benchmark against each prompt/model change.
3. Require no regression in critical-error rate; prioritize reduction in medication, numeric, polarity and unsupported-fact errors.
4. Have at least two veterinary reviewers adjudicate disagreements for critical examples.
5. Compare provider latency and cost per encounter only after the quality gate passes.
6. Consider a veterinary terminology lexicon and deterministic post-processing for obvious speech-recognition variants, but never silently rewrite uncertain drug names or doses.
7. Consider fine-tuning only when there is a legally approved, representative, sufficiently large dataset and a held-out improvement over prompt-only baselines.

## Privacy and governance gate

Do not upload real client/patient recordings to an external model or training pipeline until the clinic has approved consent language, data-processing terms, retention/deletion rules, access controls, de-identification, audit logging and applicable legal/regulatory review. Do not use VIN, Plumb's or other licensed content as training data without the relevant license. Public product demos and marketing pages do not provide access to proprietary model weights, source code or private training corpora.

## Current implementation boundary

The preview currently uses Cloudflare Workers AI through a provider interface. It does not yet have durable server-side clinician feedback storage, source-linked corrections, a benchmark runner, transcription service, or fine-tuned veterinary model. The existing local browser storage and demo cookie are not suitable for real clinical records or production feedback collection. The next implementation stage is authenticated, tenant-scoped persistence for immutable source records, generated drafts, clinician revisions and approval events, followed by a benchmark runner.
