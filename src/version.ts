import { execSync, spawnSync } from "node:child_process";
import type { SpawnSyncReturns } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { ClaudeMultiError, ErrorCode } from "@/errors";
import { detectPackageManager } from "@/util/runtime";
import { getClaudePath, tryGetClaudePath } from "@/wrapper";

export interface ClaudeMultiUpdateInfo {
  current: string;
  latest: string;
  updateAvailable: boolean;
}

export function getClaudeMultiVersion(): string {
  const pkgPath = join(dirname(fileURLToPath(import.meta.url)), "..", "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as unknown;
  if (
    typeof pkg !== "object" ||
    pkg === null ||
    typeof (pkg as { version?: unknown }).version !== "string"
  ) {
    throw new ClaudeMultiError(ErrorCode.CONFIG_CORRUPTED, "Could not read package version");
  }
  return (pkg as { version: string }).version;
}

async function getLatestClaudeMultiVersion(): Promise<string> {
  const response = await fetch("https://registry.npmjs.org/claude-multi/latest");
  const data = await response.json();
  return data.version;
}

export async function checkForClaudeMultiUpdates(): Promise<ClaudeMultiUpdateInfo> {
  try {
    const current = getClaudeMultiVersion();
    const latest = await getLatestClaudeMultiVersion();
    return {
      current,
      latest,
      updateAvailable: current !== latest,
    };
  } catch {
    return { current: "", latest: "", updateAvailable: false };
  }
}

export function upgradeClaudeMulti(): void {
  const pm = detectPackageManager();
  const commands: Record<typeof pm, string> = {
    bun: "bun upgrade -g claude-multi",
    npm: "npm update -g claude-multi",
    pnpm: "pnpm update -g claude-multi",
  };
  try {
    execSync(commands[pm], { stdio: "inherit" });
  } catch (err: unknown) {
    throw new ClaudeMultiError(
      ErrorCode.UPDATE_FAILED,
      `Failed to update claude-multi: ${err instanceof Error ? err.message : String(err)}`,
      { cause: err },
    );
  }
}

/** Windows needs a shell so `.cmd` shims execute. */
function runClaude(
  claudePath: string,
  args: string[],
  stdio: "pipe" | "inherit",
): SpawnSyncReturns<string> {
  return process.platform === "win32"
    ? spawnSync(`"${claudePath}" ${args.join(" ")}`, { shell: true, stdio, encoding: "utf-8" })
    : spawnSync(claudePath, args, { stdio, encoding: "utf-8" });
}

export function parseClaudeVersion(output: string): string | null {
  const match = output.match(/\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/);
  return match ? match[0] : null;
}

export function getClaudeCodeVersion(): string | null {
  const claudePath = tryGetClaudePath();
  if (!claudePath) return null;
  const result = runClaude(claudePath, ["--version"], "pipe");
  if (result.error || result.status !== 0) return null;
  return parseClaudeVersion(result.stdout);
}

/**
 * Delegates to Claude Code's own updater: it installs updates for native installs itself and
 * routes package-manager installs back through that package manager.
 */
export function updateClaudeCode(): void {
  const claudePath = getClaudePath();
  const result = runClaude(claudePath, ["update"], "inherit");
  if (result.error || result.status !== 0) {
    throw new ClaudeMultiError(
      ErrorCode.UPDATE_FAILED,
      `Failed to update Claude Code: ${result.error?.message ?? `claude update exited with code ${result.status}`}`,
      { cause: result.error },
    );
  }
}
