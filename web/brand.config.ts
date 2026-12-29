import { defineConfig } from "@hmziqrs/brand-check";

export default defineConfig({
  scopes: [
    {
      name: "web",
      paths: ["src"],
      html: "dist",
      stylesheet: "src/styles/app.css",
      profile: "hmziq",
      enable: ["comments"],
    },
  ],
});
