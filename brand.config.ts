import { defineConfig } from "@hmziqrs/brand-check";

export default defineConfig({
  scopes: [
    {
      name: "repo",
      paths: ["."],
      rules: ["suppressions"],
      enable: ["comments"],
    },
  ],
});
