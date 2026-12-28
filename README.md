# cageside

A fresh veterinary emergency and urgent-care clinical workspace.

## Current state

The first UI foundation is a clearly labeled demo workspace: responsive clinical whiteboard, patient detail shell, intake entry point, treatment module map, and administration shell. All sample patients are fictional and held in browser memory only. This build is **not suitable for real patient information or clinical use**.

The initial relational schema and Cloudflare Worker health route are architecture foundations only. Authentication, authorization, API CRUD, D1 provisioning, audit enforcement, secure file handling, and full clinical workflows are not yet implemented.

## Stack

- React + TypeScript + Vite
- Cloudflare Workers Static Assets with the Cloudflare Vite plugin v2
- Cloudflare D1 for relational records
- SQL migrations in `migrations/`

Cloudflare's current Vite plugin v2 uses `cloudflare.config.ts` and the `cf` CLI rather than the older Wrangler-file deployment flow. See:
- https://developers.cloudflare.com/workers/vite-plugin/v2-beta/
- https://developers.cloudflare.com/workers/configuration/cloudflare-config/
- https://developers.cloudflare.com/d1/reference/migrations/

## Local development

Requires Node.js 22.18 or later.

```sh
npm install
npm run dev
npm run build
```

## Cloudflare setup (not provisioned)

1. Authenticate the Cloudflare CLI: `npx cf login`.
2. Create a D1 database: `npx cf d1 create --name cageside-db`.
3. Copy the returned database UUID into `bindings.d1({ id: "<DATABASE_ID>", name: "cageside-db" })` in `cloudflare.config.ts`.
4. Apply the schema: `npx cf d1 migrations apply <DATABASE_ID>`.
5. Deploy after local build and API tests pass: `npm run deploy`.

Do not enter real client or patient data into the demo UI. Do not use this demo dataset as a substitute for persisted clinical records.
