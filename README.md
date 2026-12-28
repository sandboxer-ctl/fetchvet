# cageside

A fresh veterinary emergency and urgent-care clinical workspace.

## Current state

The first UI foundation includes a responsive clinical whiteboard, patient detail workspace, structured client/patient intake, medication-order entry with clinician review status, diagnostic/procedure orders, assigned nursing and monitoring tasks, time-stamped vital observations, clinical notes, and structured handoff. Sample patients are fictional; entries created in the browser are held in memory only. This build is **not suitable for real patient information or clinical use**.

The initial relational schema and Cloudflare Worker health route are architecture foundations only. Authentication, authorization, persisted CRUD, tenant isolation in API handlers, audit enforcement, secure file handling, and full diagnostic/procedure/nursing workflows remain unimplemented.

## Stack

- React + TypeScript + Vite
- Cloudflare Workers Static Assets with Cloudflare Vite plugin v2
- Cloudflare D1 for relational records
- SQL migrations in `migrations/`

The current Cloudflare Vite plugin v2 uses `cloudflare.config.ts` and the `cf` CLI. See:
- https://developers.cloudflare.com/workers/vite-plugin/v2-beta/
- https://developers.cloudflare.com/workers/configuration/cloudflare-config/
- https://developers.cloudflare.com/d1/reference/migrations/

## Local development

Requires Node.js 22.18 or later.

```sh
npm install
npm run dev
npm run build
npm test
npm run preview
```

## Isolated Cloudflare preview

The manual GitHub Actions workflow `cageside preview deploy` deploys a separate Worker named `cageside-preview` with a separate D1 binding named `cageside-preview-db`. It does not deploy to the production Worker name.

Before running it, add these repository Actions secrets:
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Then run the workflow from the GitHub Actions tab. The Cloudflare CLI can provision the preview D1 database from the named binding; apply the migration to the resulting database before enabling any persisted API workflow.

## Production

Production resources are intentionally separate (`cageside` and `cageside-db`). Do not deploy production or enter real client/patient records until authentication, authorization, persistence, audit enforcement, backup/recovery, and security verification are complete.
