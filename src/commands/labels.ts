import chalk from "chalk";
import { getSyncMode, syncModeLabel, type Instance } from "@/config";
import { SyncMode } from "@/constants";
import { LEGACY_INSTANCE_VERSION } from "@/migration";

const SYNC_MODE_COLORS: Record<SyncMode, (text: string) => string> = {
  [SyncMode.Auto]: (text) => chalk.green(text),
  [SyncMode.HalfManual]: (text) => chalk.cyan(text),
  [SyncMode.FullManual]: (text) => chalk.yellow(text),
};

export function coloredSyncMode(instance: Instance): string {
  const mode = getSyncMode(instance);
  return SYNC_MODE_COLORS[mode](syncModeLabel(mode));
}

export function versionLabel(version: string): string {
  return version === LEGACY_INSTANCE_VERSION ? `${version} (before version tracking)` : version;
}

export function providerLabel(provider: string, region: string | undefined): string {
  return region ? `${provider} (${region})` : provider;
}

export function countEnabled(plugins: Record<string, unknown>): number {
  return Object.values(plugins).filter((enabled) => enabled === true).length;
}

export function enabledMark(enabled: boolean): string {
  return enabled ? chalk.green("✓") : chalk.gray("✗");
}
