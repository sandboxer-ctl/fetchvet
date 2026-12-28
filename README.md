# cageside

A fresh veterinary emergency and urgent-care clinical workspace.

## Current state

The first UI foundation is a clearly labeled demo workspace: responsive clinical whiteboard, patient detail shell, intake entry point, treatment module map, and administration shell. All sample patients are fictional and held in browser memory only. This build is **not suitable for real patient information or clinical use**.

The initial relational schema and Cloudflare Worker health route are architecture foundations only. Authentication, authorization, API CRUD, D1 provisioning, audit enforcement, secure file handling, and full clinical workflows are not yet implemented.

## Stack

- React + TypeScript + Vite
- Cloudflare Workers Static Assets for the app shell and Worker API
- Cloudflare D1 for relational records
- SQL migrations in `migrations/`

Cloudflare recommends Workers Static Assets for new apps. See https://developers.cloudflare.com/workers/static-assets/ and https://developers.cloudflare.com/workers/framework-guides/web-apps/react/.

## Local development

```sh
npm install
npm run dev
npm run build
```

## Cloudflare setup (not provisioned)

1. Create a D1 database named cageside-db.
2. Replace the placeholder database_id in wrangler.jsonc with the actual ID.
3. Apply migrations: `npx wrangler d1 migrations apply cageside-db --remote`.
4. Configure authentication, authorization, and secrets before enabling real records.
5. Deploy only after build and API tests pass: `npm run deploy`.

Do not enter real client or patient data into the demo UI. Do not use this demo dataset as a substitute for persisted clinical records.
