import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { Config, Instance } from "@/config";
import { getConfigFile } from "@/config/location";
import { isSafeInstanceName } from "@/config/names";
import { getBaseDir } from "@/paths";
import { CONFIG_VERSION, storedSchemaVersion } from "./versions";

const KEPT_BACKUPS = 3;

function getBackupDir(): string {
  return join(getBaseDir(), ".claude-multi", "backups");
}

function copyInstanceSettings(instances: Instance[], targetDir: string): void {
  for (const [index, inst] of instances.entries()) {
    const settingsFile = join(inst.configDir, "settings.json");
    if (!existsSync(settingsFile)) continue;
    const instDir = join(targetDir, isSafeInstanceName(inst.name) ? inst.name : `_instance-${index}`);
    mkdirSync(instDir, { recursive: true });
    copyFileSync(settingsFile, join(instDir, "settings.json"));
  }
}

function pruneOldBackups(backupDir: string): void {
  for (const stale of readdirSync(backupDir).toSorted().slice(0, -KEPT_BACKUPS)) {
    rmSync(join(backupDir, stale), { force: true, recursive: true });
  }
}

export function createBackup(config: Config): string {
  const backupDir = getBackupDir();
  if (!existsSync(backupDir)) {
    mkdirSync(backupDir, { recursive: true });
  }

  const ts = new Date().toISOString().replace(/[:.]/g, "-");
  const rand = Math.random().toString(36).slice(2, 6);
  const backupPath = join(backupDir, `${ts}-${rand}-v${storedSchemaVersion(config)}-to-v${CONFIG_VERSION}`);
  mkdirSync(backupPath, { recursive: true });

  const configSrc = getConfigFile();
  if (existsSync(configSrc)) {
    copyFileSync(configSrc, join(backupPath, "config.json"));
  }

  copyInstanceSettings(config.instances, join(backupPath, "instances"));
  pruneOldBackups(backupDir);

  return backupPath;
}

export function listBackups(): string[] {
  const backupDir = getBackupDir();
  if (!existsSync(backupDir)) return [];
  return readdirSync(backupDir).toSorted().toReversed();
}
