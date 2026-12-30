import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIST = join(process.cwd(), "dist");
const HEADERS_PATH = join(DIST, "_headers");
const PAGEFIND_DIR = join(DIST, "pagefind");
const UNUSED_PAGEFIND_PREFIXES = [
  "pagefind-ui.",
  "pagefind-component-ui.",
  "pagefind-highlight.",
  "pagefind-modular-ui.",
];
const CATCH_ALL_CACHE_RULE = "  Cache-Control: public, max-age=0, must-revalidate\n";

function prunePagefind(): void {
  for (const name of readdirSync(PAGEFIND_DIR)) {
    if (UNUSED_PAGEFIND_PREFIXES.some((prefix) => name.startsWith(prefix))) rmSync(join(PAGEFIND_DIR, name));
  }
  const loader = readFileSync(join(PAGEFIND_DIR, "pagefind.js"), "utf8");
  const loaded = new Set(loader.match(/pagefind-[a-z-]+\.js(?:on)?\b/g));
  const missing = [...loaded].filter((name) => !existsSync(join(PAGEFIND_DIR, name)));
  if (missing.length > 0) throw new Error(`pagefind.js loads files this build does not have: ${missing.join(", ")}`);
}

function firstMatch(text: string, pattern: RegExp, wanted: string): string {
  const found = text.match(pattern)?.[1];
  if (!found) throw new Error(`The build has no ${wanted}`);
  return found;
}

function addEarlyHints(): void {
  const home = readFileSync(join(DIST, "index.html"), "utf8");
  const assets = readdirSync(join(DIST, "_astro")).join("\n");
  const css = firstMatch(home, /<link rel="stylesheet" href="(\/_astro\/[^"]+\.css)"/, "stylesheet on the home page");
  const font = firstMatch(assets, /^(onest-latin-wght-normal\.[^.]+\.woff2)$/m, "Latin Onest font");
  const hints = [
    `  Link: <${css}>; rel=preload; as=style`,
    `  Link: </_astro/${font}>; rel=preload; as=font; type=font/woff2; crossorigin`,
  ].join("\n");
  const headers = readFileSync(HEADERS_PATH, "utf8");
  if (!headers.includes(CATCH_ALL_CACHE_RULE)) throw new Error("_headers has no catch-all Cache-Control rule");
  writeFileSync(
    HEADERS_PATH,
    headers.replace(CATCH_ALL_CACHE_RULE, (rule) => `${rule}${hints}\n`),
  );
}

prunePagefind();
addEarlyHints();
