# cageside

**cageside** is a mobile-first, treatment-first veterinary workflow prototype focused on the patient treatment sheet and clinician-reviewed documentation. It is not a full EMR or practice-management system.

## Preview status

The Cloudflare preview is a demo only. Patient records, templates, and user preferences are stored in the browser on the current device. Demo records are fictional. The preview login uses a shared test code; account creation only saves a local demo profile. There is no real account authentication, hospital-level authorization, shared patient database, or production backup.

**Do not enter real client or patient information. Do not use this preview to direct patient care.**

AI-generated SOAP notes, physical-exam drafts, and visit summaries are drafts only and require clinician review. Audio capture/transcription is browser-dependent and is not a validated clinical transcription service.

## Current prototype workflows

- Demo sign-in and local preview profile setup
- Patient intake and editable patient records
- Active-patient whiteboard and patient status
- Treatment sheet with hour-based scheduling, due/overdue/completed states, and medication/fluid order entry
- Physical-exam documentation and browser dictation where supported
- Preview-only AI draft endpoints for SOAP, physical exam, and visit summaries
- User settings and locally saved templates

The prototype stores patient and treatment data in browser localStorage. It does not currently use the D1 schema for clinical persistence.

## Engineering

Requires Node.js 22 or newer.

```sh
npm install
npm run dev
npm run build
npm test
```

The preview workflow runs the TypeScript/Vite build and automated tests before deployment. Dependencies are currently declared with floating latest tags and a committed lockfile is not yet present; reproducible dependency pinning remains an engineering task.

## Clinical and security release gates

Before any real clinical use, this project needs, at minimum:

1. Server-side authentication, secure password handling, session revocation, account recovery, and role-based authorization.
2. Hospital-level tenant isolation enforced by the server for every patient, encounter, treatment, document, and user preference.
3. Durable D1 (or equivalent) persistence with reviewed migrations, backups, recovery tests, and append-only audit events.
4. A canonical clinical data model separating treatment orders, scheduled administrations, actual administrations, vitals, diagnostics, source records, and reviewed documents.
5. Concurrency controls and clear conflict handling for multiple clinicians editing the same encounter.
6. Clinical validation and a veterinarian-reviewed benchmark for medication names, concentrations, units, doses, routes, frequencies, negation, laterality, and administration status.
7. Consent, retention, access control, and data-processing review for audio and AI providers.
8. iOS Safari/iPadOS device testing, accessibility checks, keyboard/touch testing, and performance measurement under realistic clinical workflows.
9. A security review and a separate production release approval.

The D1 migrations currently provide schema groundwork only. The Worker has no D1 binding and no clinical CRUD endpoints. The shared demo cookie is preview-only and is not authentication. Medication calculations are arithmetic helpers only; they do not validate clinical appropriateness or recommend doses.

## Research anchors

- DoorDash design: https://about.doordash.com/en-us/design
- Uber rider-app architecture: https://www.uber.com/us/en/blog/new-rider-app-architecture/
- Instinct Treatment Plan: https://instinct.vet/products/instinct-treatment-plan/
- IDEXX SmartFlow: https://software.idexx.com/products/SmartFlow
- SmartFlow whiteboards: https://docs.smartflowsheet.com/en/browse-documentation/whiteboards-monitor-in-clinic-patients/about-whiteboards
- ezyVet overview: https://www.ezyvet.com/overview
- ScribbleVet: https://instinct.vet/products/scribblevet/
- CoVet: https://co.vet/veterinary-ai-scribe/
- AAHA 2024 Fluid Therapy Guidelines: https://www.aaha.org/resources/2024-aaha-fluid-therapy-guidelines-for-dogs-and-cats/section-8-fluid-administration-and-monitoring/
- Apple Human Interface Guidelines: https://developer.apple.com/design/human-interface-guidelines/design-principles
- React custom Hooks: https://react.dev/learn/reusing-logic-with-custom-hooks
- Web Vitals INP: https://web.dev/articles/inp
