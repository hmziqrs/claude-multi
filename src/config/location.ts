import { homedir } from "node:os";
import { join } from "node:path";

let testConfigDir: string | undefined;

export function setTestConfigDir(dir: string): void {
  testConfigDir = dir;
}

export function clearTestConfigDir(): void {
  testConfigDir = undefined;
}

export function getConfigDir(): string {
  return testConfigDir ?? join(homedir(), ".claude-multi");
}

export function getConfigFile(): string {
  return join(getConfigDir(), "config.json");
}
