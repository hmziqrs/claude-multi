import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Instance } from "@/config";
import { toMessage } from "@/errors";
import { printError } from "@/output";
import { writeJsonFileAtomicSync } from "@/util/json-file";
import { getClaudeMultiVersion } from "@/version";
import { buildWrapperScript, isWrapperScript, tryGetClaudePath, writeWrapperScript } from "@/wrapper";
import { syncInstanceEnv } from "./provider-env";
import { LEGACY_INSTANCE_VERSION } from "./versions";

const CLAUDE_STATE_MIGRATION_VERSION = 13;

interface InstanceMigration {
  version: string;
  description: string;
  migrate: (instance: Instance) => Promise<Instance>;
}

function isCreatedByCurrentVersion(instance: Instance): boolean {
  const created = instance.createdWithVersion;
  if (!created || created === LEGACY_INSTANCE_VERSION) return false;
  return created === getClaudeMultiVersion();
}

function instanceMigration(
  version: string,
  description: string,
  apply: (instance: Instance) => void,
): InstanceMigration {
  return {
    version,
    description,
    migrate: (instance) => {
      if (!isCreatedByCurrentVersion(instance)) apply(instance);
      return Promise.resolve(instance);
    },
  };
}

function rewriteIfStale(binaryPath: string, expected: string): void {
  const current = readFileSync(binaryPath, "utf-8");
  if (current === expected || !isWrapperScript(current)) return;
  writeWrapperScript(binaryPath, expected);
}

function regenerateWrapper(instance: Instance): void {
  if (!existsSync(instance.binaryPath)) return;

  const claudePath = tryGetClaudePath();
  if (claudePath === null) {
    printError(
      `[migration] Could not find claude binary, skipping wrapper regeneration for instance: ${instance.name}`,
    );
    return;
  }

  const expected = buildWrapperScript(instance, claudePath);
  try {
    rewriteIfStale(instance.binaryPath, expected);
  } catch (err: unknown) {
    printError(`[migration] Could not rewrite ${instance.binaryPath}: ${toMessage(err)}`);
  }
}

function updateClaudeJson(configDir: string): void {
  const stateFile = join(configDir, ".claude.json");
  if (!existsSync(stateFile)) return;

  try {
    const raw = JSON.parse(readFileSync(stateFile, "utf-8")) as Record<string, unknown>;
    if (typeof raw.migrationVersion !== "number" || raw.migrationVersion >= CLAUDE_STATE_MIGRATION_VERSION) return;

    raw.migrationVersion = CLAUDE_STATE_MIGRATION_VERSION;
    writeJsonFileAtomicSync(stateFile, raw);
  } catch (err: unknown) {
    printError(`[migration] Could not update ${stateFile}: ${toMessage(err)}`);
  }
}

function refreshProviderEnv(instance: Instance): void {
  syncInstanceEnv(instance, "overwrite-legacy-defaults", "refresh provider env");
}

export const INSTANCE_MIGRATIONS: InstanceMigration[] = [
  instanceMigration(
    "0.6.2",
    "Regenerate wrappers and update stale .claude.json for current claude-multi behavior",
    (instance) => {
      regenerateWrapper(instance);
      updateClaudeJson(instance.configDir);
    },
  ),
  instanceMigration(
    "0.6.3",
    "Sync provider template env vars (model names, thinking/output limits) to latest",
    (instance) => syncInstanceEnv(instance, "preserve-custom", "sync provider template"),
  ),
  instanceMigration(
    "0.11.1",
    "Sync provider env to current templates: model slots always updated; tunable vars refreshed when holding a known legacy default (e.g. GLM MAX_OUTPUT_TOKENS 64000)",
    refreshProviderEnv,
  ),
  instanceMigration("0.12.0", "Sync provider env to the current provider templates", refreshProviderEnv),
  instanceMigration(
    "0.13.0",
    "Provider templates: GLM official mapping, MiniMax M3.1 Flash, DeepSeek V4.1 Flash, Kimi K3.1 Pro standard, Qwen3.8/3.7, and Claude Code output/context variables",
    refreshProviderEnv,
  ),
];
