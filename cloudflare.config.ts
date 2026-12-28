import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig(({ isPreview, mode }) => {
  const preview = isPreview || mode === "preview" || mode === "development";
  return {
    worker: defineWorker({
      name: preview ? "cageside-preview" : "cageside",
      entrypoint: "./worker/index.ts",
      compatibilityDate: "2026-12-27",
      assets: {
        notFoundHandling: "single-page-application",
        runWorkerFirst: ["/api/*"],
      },
      env: {
        AI: bindings.ai({ dev: { remote: true } }),
        APP_ENV: bindings.text(preview ? "preview" : "production"),
      },
    }),
  };
});
