import { existsSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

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
  try {
    return realpathSync.native(path);
  } catch {
    return resolve(path);
  }
}

export function isDefaultClaudeDir(path: string): boolean {
  return canonicalPath(path) === canonicalPath(getDefaultClaudeDir());
}

export function hasDefaultClaudeConfig(): boolean {
  const defaultDir = getDefaultClaudeDir();
  return existsSync(defaultDir) && existsSync(join(defaultDir, "settings.json"));
}
