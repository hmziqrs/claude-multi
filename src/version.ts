import { execSync, spawnSync } from "node:child_process";
import type { SpawnSyncReturns } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import semver from "semver";
import { ClaudeMultiError, ErrorCode, toMessage } from "@/errors";
import { detectPackageManager } from "@/util/runtime";
import { getClaudePath, tryGetClaudePath } from "@/wrapper";

export interface ClaudeMultiUpdateInfo {
  current: string;
  latest: string;
  updateAvailable: boolean;
}

let cachedVersion: string | null = null;

export function getClaudeMultiVersion(): string {
  if (cachedVersion) return cachedVersion;
  const pkgPath = join(dirname(fileURLToPath(import.meta.url)), "..", "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as unknown;
  if (typeof pkg !== "object" || pkg === null || typeof (pkg as { version?: unknown }).version !== "string") {
    throw new ClaudeMultiError(ErrorCode.CONFIG_CORRUPTED, "Could not read package version");
  }
  cachedVersion = (pkg as { version: string }).version;
  return cachedVersion;
}

async function getLatestClaudeMultiVersion(): Promise<string> {
  const response = await fetch("https://registry.npmjs.org/claude-multi/latest", {
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    throw new ClaudeMultiError(ErrorCode.UPDATE_FAILED, `Registry returned HTTP ${response.status}`);
  }
  const data = (await response.json()) as { version?: unknown };
  if (typeof data.version !== "string") {
    throw new ClaudeMultiError(ErrorCode.UPDATE_FAILED, "Invalid version payload from npm registry");
  }
  return data.version;
}

export async function checkForClaudeMultiUpdates(): Promise<ClaudeMultiUpdateInfo> {
  try {
    const current = getClaudeMultiVersion();
    const latest = await getLatestClaudeMultiVersion();
    const updateAvailable =
      semver.valid(latest) !== null && semver.valid(current) !== null ? semver.gt(latest, current) : current !== latest;
    return {
      current,
      latest,
      updateAvailable,
    };
  } catch {
    return { current: "", latest: "", updateAvailable: false };
  }
}

export function upgradeClaudeMulti(): void {
  const pm = detectPackageManager();
  const commands: Record<typeof pm, string> = {
    bun: "bun add -g claude-multi@latest",
    npm: "npm update -g claude-multi",
    pnpm: "pnpm update -g claude-multi",
  };
  try {
    execSync(commands[pm], { stdio: "inherit" });
  } catch (err: unknown) {
    throw new ClaudeMultiError(ErrorCode.UPDATE_FAILED, `Failed to update claude-multi: ${toMessage(err)}`, {
      cause: err,
    });
  }
}

const VERSION_CHECK_TIMEOUT_MS = 10_000;

function runClaude(claudePath: string, args: string[], stdio: "pipe" | "inherit"): SpawnSyncReturns<string> {
  const timeout = stdio === "pipe" ? VERSION_CHECK_TIMEOUT_MS : undefined;
  if (process.platform === "win32") {
    // why: Windows cannot spawn .cmd shims directly without a shell.
    return spawnSync(`"${claudePath}"`, args, { shell: true, stdio, timeout, encoding: "utf-8" });
  }
  return spawnSync(claudePath, args, { stdio, timeout, encoding: "utf-8" });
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
