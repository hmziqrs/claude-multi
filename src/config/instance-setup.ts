import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { ClaudeMultiError, ErrorCode, toMessage } from "@/errors";
import {
  applyProviderTemplate,
  syncProviderEnvToSettings,
  type ProviderEnvSyncResult,
  type ProviderTemplate,
} from "@/templates";
import { writeJsonFileAtomic } from "@/util/json-file";
import { ensureDir } from "./fs";
import { loadConfig, saveConfigAtomic } from "./store";
import type { Instance } from "./types";

export async function initializeInstanceState(configDir: string): Promise<void> {
  const stateFile = join(configDir, ".claude.json");
  if (existsSync(stateFile)) return;
  ensureDir(configDir);

  const onboardedState = {
    numStartups: 1,
    installMethod: "global",
    autoUpdates: true,
    hasSeenTasksHint: true,
    hasCompletedOnboarding: true,
    lastOnboardingVersion: "2.0.31",
    firstStartTime: new Date().toISOString(),
    userID: randomBytes(32).toString("hex"),
    promptQueueUseCount: 0,
    sonnet45MigrationComplete: true,
    opus45MigrationComplete: true,
    thinkingMigrationComplete: true,
    sonnet1m45MigrationComplete: true,
    opusProMigrationComplete: true,
    migrationVersion: 13,
  };

  await writeFile(stateFile, JSON.stringify(onboardedState, null, 2), "utf-8");
}

export async function mergeProviderEnv(configDir: string, template: ProviderTemplate, apiKey: string): Promise<void> {
  const settingsFile = join(configDir, "settings.json");

  let existing: Record<string, unknown> = {};
  if (existsSync(settingsFile)) {
    existing = JSON.parse(await readFile(settingsFile, "utf-8")) as Record<string, unknown>;
  }

  const env = (existing.env as Record<string, string> | undefined) ?? {};
  const templateSettings = applyProviderTemplate(template, apiKey) as { env: Record<string, string> };

  existing.env = { ...env, ...templateSettings.env };
  existing.includeCoAuthoredBy = template.settings.includeCoAuthoredBy;
  existing.alwaysThinkingEnabled = template.settings.alwaysThinkingEnabled;

  await writeJsonFileAtomic(settingsFile, existing);
}

function syncProviderEnv(instance: Instance): ProviderEnvSyncResult {
  try {
    return syncProviderEnvToSettings(instance.configDir, {
      providerTemplate: instance.providerTemplate,
      providerRegion: instance.providerRegion,
      tunablePolicy: "overwrite-legacy-defaults",
    });
  } catch (err: unknown) {
    throw new ClaudeMultiError(
      ErrorCode.CONFIG_CORRUPTED,
      `Failed to sync provider template for '${instance.name}': ${toMessage(err)}`,
    );
  }
}

function assertNotSkipped(result: ProviderEnvSyncResult, instanceName: string): void {
  if (result.status !== "skipped") return;
  if (result.reason === "no-settings") {
    throw new ClaudeMultiError(ErrorCode.INSTANCE_DIR_NOT_FOUND, `No settings.json found for '${instanceName}'`);
  }
  throw new ClaudeMultiError(
    ErrorCode.INSTANCE_NOT_FOUND,
    result.providerName
      ? `Unknown provider template '${result.providerName}'`
      : `Could not detect provider for '${instanceName}'`,
  );
}

async function recordProvider(instanceName: string, result: ProviderEnvSyncResult): Promise<void> {
  const config = await loadConfig();
  const instance = config.instances.find((i) => i.name === instanceName);
  if (!instance) return;

  let needsSave = false;
  if (!instance.providerTemplate && result.providerName) {
    instance.providerTemplate = result.providerName;
    needsSave = true;
  }
  if (result.region && instance.providerRegion !== result.region) {
    instance.providerRegion = result.region;
    needsSave = true;
  }
  if (needsSave) await saveConfigAtomic(config);
}

export async function syncProviderTemplateForInstance(instance: Instance): Promise<void> {
  const result = syncProviderEnv(instance);
  assertNotSkipped(result, instance.name);
  await recordProvider(instance.name, result);
}
