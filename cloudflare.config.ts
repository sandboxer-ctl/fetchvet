import { bindings, defineConfig, defineWorker } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: defineWorker({
    name: "cageside",
    entrypoint,
    compatibilityDate: "2026-12-27",
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    env: {
      DB: bindings.d1({ name: "cageside-db" }),
    },
    observability: { enabled: true },
  }),
});
