import { rehypeHeadingIds, unified } from "@astrojs/markdown-remark";
import brand from "@hmziqrs/brand-astro/integration";
import { headingAnchor } from "@hmziqrs/brand-core/markdown/heading-anchor";
import { defineConfig } from "astro/config";
import { fileURLToPath } from "node:url";

const fromRepo = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));

export default defineConfig({
  output: "static",
  trailingSlash: "always",
  prefetch: { defaultStrategy: "hover" },
  devToolbar: { enabled: false },
  server: { port: 4420 },
  markdown: { processor: unified({ rehypePlugins: [rehypeHeadingIds, headingAnchor] }) },
  integrations: [
    brand({
      site: "./src/site.ts",
      check: "error",
      search: true,
      fonts: { sans: true, mono: true, arabic: false },
    }),
  ],
  vite: {
    resolve: {
      alias: {
        "@repo": fromRepo(""),
        "@": fromRepo("src"),
      },
    },
    build: {
      assetsInlineLimit: (filePath) => (/\.woff2?$/.test(filePath) ? false : undefined),
    },
  },
});
