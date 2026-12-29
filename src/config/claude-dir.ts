import { existsSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

export const SYNC_DIRS = ["plugins", "skills"] as const;

let testDefaultClaudeDir: string | undefined;

export function setTestDefaultClaudeDir(dir: string): void {
  testDefaultClaudeDir = dir;
}

export function clearTestDefaultClaudeDir(): void {
  testDefaultClaudeDir = undefined;
}

export function getDefaultClaudeDir(): string {
  if (testDefaultClaudeDir) return testDefaultClaudeDir;
  return join(homedir(), ".claude");
}

function canonicalPath(path: string): string {
  const absolute = resolve(path);
  if (existsSync(absolute)) return realpathSync.native(absolute);
  const parent = dirname(absolute);
  return parent === absolute ? absolute : join(canonicalPath(parent), basename(absolute));
}

function contains(parent: string, child: string): boolean {
  const path = relative(parent, child);
  return path === "" || !(path === ".." || path.startsWith(`..${sep}`) || isAbsolute(path));
}

export function overlapsDefaultClaudeDir(path: string): boolean {
  const candidate = canonicalPath(path);
  const defaultDir = canonicalPath(getDefaultClaudeDir());
  return contains(candidate, defaultDir) || contains(defaultDir, candidate);
}

export function hasDefaultClaudeConfig(): boolean {
  const defaultDir = getDefaultClaudeDir();
  return existsSync(defaultDir) && existsSync(join(defaultDir, "settings.json"));
}
