# cageside

Treatment-first veterinary treatment sheets and clinical documentation. This project is intentionally not a full EMR or practice-management system.

The live treatment sheet is the primary workspace. Patient intake creates context; the whiteboard shows active treatment patients; SOAP and owner discharge are derived from reviewed source information.

## Current implementation status
This branch is an interactive visual/product prototype. It includes demo login, patient intake, initial treatment-plan entry, responsive treatment timeline, whiteboard, SOAP editor, and owner discharge draft. Demo records are fictional and saved only in the browser. The preview SOAP generator calls Cloudflare Workers AI from a server-side Worker endpoint. It creates a structured draft from patient context, entered observations, treatment-entry statuses, and the reviewed transcript. Audio capture is not enabled yet; users can paste or dictate text into the transcript field. AI output must be reviewed by a veterinarian. Do not enter real client or patient data.

## Design
Cooper Black wordmark (local font if installed, graceful serif fallback otherwise); cobalt blue; translucent blue-white surfaces; phone and tablet first. The treatment sheet has a sticky patient header, time strip, and category navigation.

## Development
Node.js 22+: npm install; npm run dev; npm run build.

## Clinical safety and next steps
Before clinical use, implement server-side authentication and authorization, hospital-level tenant isolation, persisted treatment CRUD, append-only administration events, production transcription/AI provider integration with consent and review, EMR integration adapters, backup/recovery, and security review. AI output remains a draft until clinician approval. Orders remain distinct from actual administrations. This prototype does not recommend medication doses or fluid rates. Workers AI inference may incur Cloudflare usage charges when a SOAP draft is generated.

## Research anchors
Instinct Treatment Plan: https://instinct.vet/products/instinct-treatment-plan/
IDEXX SmartFlow: https://software.idexx.com/products/SmartFlow
AAHA 2024 Fluid Therapy: https://www.aaha.org/resources/2024-aaha-fluid-therapy-guidelines-for-dogs-and-cats/
AAHA 2020 Anesthesia and Monitoring: https://www.aaha.org/resources/2020-aaha-anesthesia-and-monitoring-guidelines-for-dogs-and-cats/
AAHA 2022 Pain Management: https://www.aaha.org/resources/2022-aaha-pain-management-guidelines-for-dogs-and-cats/
ScribbleVet: https://instinct.vet/products/scribblevet/
PawfectNotes: https://pawfectnotes.com/en/vet-ai-scribe/
Acorn: https://acorn.vet/
Cloudflare React + Vite: https://developers.cloudflare.com/workers/framework-guides/web-apps/react/

Never merge to main without explicit user approval. Confirm successful preview deployment and live smoke test before sharing a preview URL.