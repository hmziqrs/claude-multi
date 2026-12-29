import type { Config, MigrationMeta } from "@/config";
import { MigrationStatus } from "@/constants";
import { toMessage } from "@/errors";
import { createBackup } from "./backup";
import { createLock, releaseLock } from "./lock";
import { CONFIG_VERSION, storedSchemaVersion } from "./versions";

export function needsMigration(config: Config): boolean {
  if (config.migrationMeta?.migrationStatus === MigrationStatus.Failed) return false;
  return storedSchemaVersion(config) !== CONFIG_VERSION;
}

export function clearMigrationFailure(config: Config): Config {
  if (config.migrationMeta) {
    config.migrationMeta.migrationStatus = MigrationStatus.Pending;
    delete config.migrationMeta.failureInfo;
  }
  return config;
}

function failedMeta(err: unknown, fromVersion: string): MigrationMeta {
  return {
    migrationStatus: MigrationStatus.Failed,
    lastMigrationAt: new Date().toISOString(),
    migratedFromVersion: fromVersion,
    failureInfo: {
      failedAt: new Date().toISOString(),
      error: toMessage(err),
      step: "migration",
      canRetry: true,
    },
  };
}

export function runMigration(config: Config): Config {
  if (!needsMigration(config)) return config;
  if (!createLock()) return config;

  const fromVersion = storedSchemaVersion(config);

  try {
    createBackup(config);

    config.version = CONFIG_VERSION;
    config.migrationMeta = {
      lastMigrationAt: new Date().toISOString(),
      migratedFromVersion: fromVersion,
      migrationStatus: MigrationStatus.Completed,
    };

    return config;
  } catch (err: unknown) {
    config.migrationMeta = failedMeta(err, fromVersion);
    throw err;
  } finally {
    releaseLock();
  }
}

export function getMigrationStatus(config: Config): MigrationMeta | null {
  return config.migrationMeta ?? null;
}
