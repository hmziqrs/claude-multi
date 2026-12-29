import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { ClaudeMultiError, ErrorCode, toMessage } from "@/errors";
import { writeJsonFileAtomic } from "@/util/json-file";
import { ensureDir } from "./fs";
import type { Config } from "./types";

let testConfigDir: string | undefined;

export function setTestConfigDir(dir: string): void {
  testConfigDir = dir;
}

export function clearTestConfigDir(): void {
  testConfigDir = undefined;
}

function getConfigDir(): string {
  return testConfigDir ?? join(homedir(), ".claude-multi");
}

function getConfigFile(): string {
  return join(getConfigDir(), "config.json");
}

function isConfig(raw: unknown): raw is Config {
  return (
    typeof raw === "object" &&
    raw !== null &&
    Array.isArray((raw as Config).instances) &&
    typeof (raw as Config).version === "string"
  );
}

export async function saveConfigAtomic(config: Config): Promise<void> {
  ensureDir(getConfigDir());
  await writeJsonFileAtomic(getConfigFile(), config);
}

async function createDefaultConfig(): Promise<Config> {
  const config: Config = { instances: [], version: "2.0.0" };
  await saveConfigAtomic(config);
  return config;
}

async function readConfigFile(): Promise<Config> {
  const content = await readFile(getConfigFile(), "utf-8");
  try {
    const raw = JSON.parse(content) as unknown;
    if (!isConfig(raw)) {
      throw new ClaudeMultiError(ErrorCode.CONFIG_CORRUPTED, "Config file has an unexpected shape", { cause: raw });
    }
    return raw;
  } catch (err: unknown) {
    if (err instanceof ClaudeMultiError) throw err;
    throw new ClaudeMultiError(ErrorCode.CONFIG_CORRUPTED, `Config file is corrupted: ${toMessage(err)}`, {
      cause: err,
    });
  }
}

async function migrateAndSave(stored: Config, migrate: (config: Config) => Config): Promise<Config> {
  let config = stored;
  try {
    config = migrate(stored);
    await saveConfigAtomic(config);
    return config;
  } catch (err) {
    await saveConfigAtomic(config).catch(() => {});
    throw err;
  }
}

function backfillCreatedWithVersion(config: Config, version: string): boolean {
  let backfilled = false;
  for (const [index, instance] of config.instances.entries()) {
    if (instance.createdWithVersion) continue;
    config.instances[index] = { ...instance, createdWithVersion: version };
    backfilled = true;
  }
  return backfilled;
}

async function upgradeConfig(stored: Config): Promise<Config> {
  const { needsMigration, runMigration, LEGACY_INSTANCE_VERSION } = await import("@/migration");
  const config = needsMigration(stored) ? await migrateAndSave(stored, runMigration) : stored;
  if (backfillCreatedWithVersion(config, LEGACY_INSTANCE_VERSION)) {
    await saveConfigAtomic(config);
  }
  return config;
}

export async function loadConfig(): Promise<Config> {
  ensureDir(getConfigDir());
  if (!existsSync(getConfigFile())) return createDefaultConfig();
  return upgradeConfig(await readConfigFile());
}
