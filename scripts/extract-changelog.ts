import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const args = process.argv.slice(2);
const version = args[0];
const outIdx = args.indexOf("--out");
const outPath = outIdx !== -1 ? args[outIdx + 1] : null;

if (!version) {
  console.error("Usage: extract-changelog.ts <version> [--out <path>]");
  process.exit(2);
}

const HEADING_RE = /^## \[([^\]]+)\]/;

function sectionFor(lines: string[], wanted: string): string | null {
  const start = lines.findIndex((line) => line.match(HEADING_RE)?.[1] === wanted);
  if (start === -1) return null;

  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => HEADING_RE.test(line));
  const body = (end === -1 ? rest : rest.slice(0, end)).join("\n");
  return `${body.replace(/^\n+/, "").replace(/\n+$/, "")}\n`;
}

const changelog = readFileSync(resolve("CHANGELOG.md"), "utf8");
const section = sectionFor(changelog.split("\n"), version);

if (section === null) {
  console.error(`No CHANGELOG section found for version ${version}`);
  process.exit(1);
}

if (outPath) {
  writeFileSync(resolve(outPath), section);
} else {
  process.stdout.write(section);
}
