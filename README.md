# fetchvet

A mobile-first veterinary urgent and emergency care workflow application.

## Product principles

- Clinician-entered triage and medical orders only. The application does not diagnose, assign urgency, or recommend treatment.
- Patient, client, visit, treatment, and handoff records are linked and auditable.
- Responsive workflows for iPhone, iPad, and desktop.
- Forest sage brand accent: `#315B46`; product name is always lowercase: **fetchvet**.

## Stack

- React + TypeScript + Vite
- Cloudflare Workers API
- Cloudflare D1 relational database
- Cloudflare R2 private attachments

## Local development

```sh
npm install
npm run dev
npm run build
```

## Cloudflare setup

1. Create a D1 database named `fetchvet-db`.
2. Create a private R2 bucket named `fetchvet-private-files`.
3. Replace the D1 `database_id` placeholder in `wrangler.toml`.
4. Apply migrations with `npx wrangler d1 migrations apply fetchvet-db`.
5. Configure authentication and authorization before enabling clinical API routes.
6. Connect this repository to Cloudflare Pages for the frontend; configure the Worker separately.

## Safety and status

The current frontend is an interactive demo using fictional records held in browser memory. It is not connected to persistent storage and must not be used with real client or patient information.

The Worker currently exposes health status only. Clinical API routes intentionally remain disabled until authentication, role-based authorization, input validation, audit logging, and secure attachment access are implemented and tested.

No HIPAA or other regulatory compliance claim is made.
