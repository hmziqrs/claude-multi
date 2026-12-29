import { hmziq } from "@hmziqrs/brand-core/presets/hmziq";
import { defineSite } from "@hmziqrs/brand-core/site";
import { author } from "#src/lib/author";
import { GITHUB, NPM, OG_IMAGE_ALT, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "#src/lib/constants";

export default defineSite({
  preset: hmziq,
  id: "claude-multi",
  url: SITE_URL,
  trailingSlash: "always",
  name: SITE_NAME,
  wordmark: SITE_NAME,
  description: SITE_DESCRIPTION,
  lang: "en",
  nav: [
    { label: "Docs", href: "/docs/" },
    { label: "Providers", href: "/providers/" },
    { label: "Blog", href: "/blog/" },
    { label: "Changelog", href: "/changelog/" },
    { label: "FAQ", href: "/faq/" },
  ],
  cta: { label: "Get started", href: "/docs/getting-started/" },
  github: GITHUB,
  footer: {
    command: "bun add -g claude-multi",
    columns: [
      {
        title: "Product",
        links: [
          { label: "Docs", href: "/docs/" },
          { label: "Get started", href: "/docs/getting-started/" },
          { label: "Usage", href: "/docs/usage/" },
          { label: "Configuration", href: "/docs/configuration/" },
          { label: "Changelog", href: "/changelog/" },
        ],
      },
      {
        title: "Resources",
        links: [
          { label: "Providers", href: "/providers/" },
          { label: "How it works", href: "/docs/how-it-works/" },
          { label: "Plugins and MCP", href: "/docs/plugins-mcp/" },
          { label: "Troubleshooting", href: "/docs/troubleshooting/" },
          { label: "FAQ", href: "/faq/" },
        ],
      },
      {
        title: "Project",
        links: [
          { label: "About", href: "/about/" },
          { label: "Blog", href: "/blog/" },
          { label: "Issues", href: `${GITHUB}/issues`, external: true },
          { label: "Contributing", href: `${GITHUB}/blob/master/CONTRIBUTING.md`, external: true },
          { label: "Privacy policy", href: "/privacy/" },
          { label: "Terms of use", href: "/terms/" },
          { label: "MIT license", href: `${GITHUB}/blob/master/LICENSE`, external: true },
        ],
      },
    ],
  },
  author: { name: author.name, href: author.url, symbol: "Hq", socials: author.socials },
  tags: { href: (tag) => `/tags/${tag}/` },
  feeds: { rss: "/feed.xml", title: "claude-multi Blog" },
  sitemap: "/sitemap-index.xml",
  og: { image: { src: "/og.png", width: 1200, height: 630, alt: OG_IMAGE_ALT } },
  icons: { dir: "./icons" },
  software: {
    applicationCategory: "DeveloperApplication",
    operatingSystem: "macOS, Linux, Windows",
    downloadUrl: NPM,
    offers: { price: "0.00", priceCurrency: "USD" },
  },
  firebase: {
    apiKey: "AIzaSyDAdEgdNAke2wl0q4mBixEDMgQ21J7J71w",
    authDomain: "claude-multi.firebaseapp.com",
    projectId: "claude-multi",
    storageBucket: "claude-multi.firebasestorage.app",
    messagingSenderId: "961698441477",
    appId: "1:961698441477:web:2b9cfbd3d9a88149ee6f6c",
    measurementId: "G-0VRZJQKZT8",
  },
});
