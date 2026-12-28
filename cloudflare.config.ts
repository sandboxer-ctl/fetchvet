import { bindings, defineConfig, defineWorker } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig(({ mode }) => {
  const isStaging = mode === "staging";
  return {
    worker: defineWorker({
      name: isStaging ? "cageside-preview" : "cageside",
      entrypoint,
      compatibilityDate: "2026-12-27",
      assets: {
        notFoundHandling: "single-page-application",
        runWorkerFirst: ["/api/*"],
      },
      env: {
        DB: bindings.d1({
          name: isStaging ? "cageside-preview-db" : "cageside-db",
        }),
      },
      observability: { enabled: true },
    }),
  };
});
