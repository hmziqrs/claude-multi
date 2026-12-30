import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "claude-multi",
    compatibilityDate: "2026-11-01",
    domains: ["claude-multi.hmziq.xyz"],
    workersDev: false,
    previewUrls: true,
    assets: { htmlHandling: "force-trailing-slash", notFoundHandling: "404-page" },
  },
});
