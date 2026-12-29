import semver from "semver";
import type { Config } from "@/config";
import { getClaudeMultiVersion } from "@/version";
import { createBackup } from "./backup";
import { INSTANCE_MIGRATIONS } from "./instance-steps";
import { createLock, releaseLock } from "./lock";
import { hasProviderEnvDrift, syncInstanceEnv } from "./provider-env";

function storedInstanceVersion(config: Config): string {
  if (config.instanceMigrationVersion) return config.instanceMigrationVersion;
  return "0.0.0";
}

function isBetween(version: string, after: semver.SemVer, upTo: string): boolean {
  return semver.gt(version, after) && semver.lte(version, upTo);
}

export function needsInstanceMigration(config: Config): boolean {
  const current = getClaudeMultiVersion();
  const stored = semver.coerce(config.instanceMigrationVersion ?? "");
  if (!stored) return true;
  return (
    config.instances.some(hasProviderEnvDrift) || INSTANCE_MIGRATIONS.some((m) => isBetween(m.version, stored, current))
  );
}

function advanceStoredVersion(config: Config): void {
  const current = getClaudeMultiVersion();
  const stored = semver.coerce(config.instanceMigrationVersion ?? "");
  if (!stored || semver.lt(stored, current)) {
    config.instanceMigrationVersion = current;
  }
}

async function applyPendingMigrations(config: Config, currentVersion: string): Promise<void> {
  const stored = semver.coerce(storedInstanceVersion(config));
  const pending = INSTANCE_MIGRATIONS.filter((m) =>
    stored ? isBetween(m.version, stored, currentVersion) : true,
  ).toSorted((a, b) => semver.compare(a.version, b.version));

  for (const migration of pending) {
    for (const [index, instance] of config.instances.entries()) {
      config.instances[index] = await migration.migrate({ ...instance });
    }
  }
}

function repairProviderEnvDrift(config: Config): void {
  for (const instance of config.instances) {
    if (hasProviderEnvDrift(instance)) {
      syncInstanceEnv(instance, "overwrite-legacy-defaults", "refresh provider env");
    }
  }
}

export async function runInstanceMigrations(config: Config): Promise<Config> {
  if (!needsInstanceMigration(config)) {
    advanceStoredVersion(config);
    return config;
  }

  if (!createLock()) return config;

  try {
    createBackup(config);

    const currentVersion = getClaudeMultiVersion();
    await applyPendingMigrations(config, currentVersion);
    repairProviderEnvDrift(config);

    config.instanceMigrationVersion = currentVersion;
    return config;
  } finally {
    releaseLock();
  }
}
