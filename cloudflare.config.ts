import { bindings, defineConfig, defineWorker } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig(({ mode, isPreview }) => {
  const preview = isPreview || mode === "staging" || mode === "development";
  return {
    worker: defineWorker({
      name: "fetchvet",
      entrypoint,
      compatibilityDate: "2026-12-27",
      previewUrls: true,
      assets: {
        notFoundHandling: "single-page-application",
        runWorkerFirst: ["/api/*"]
      },
      env: {
        AI: bindings.ai({ dev: { remote: true } }),
        APP_ENV: bindings.text(preview ? "preview" : "production")
      },
      observability: { enabled: true }
    })
  };
});