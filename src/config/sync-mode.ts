import { SyncMode } from "@/constants";
import type { Instance } from "./types";

const VALID_SYNC_MODES = new Set<string>(Object.values(SyncMode));

export function getSyncMode(instance: Instance): SyncMode {
  if (instance.syncMode && VALID_SYNC_MODES.has(instance.syncMode)) return instance.syncMode;
  if (instance.autoSync === false) return SyncMode.FullManual;
  return SyncMode.Auto;
}

export function syncModeLabel(mode: SyncMode): string {
  const labels: Record<SyncMode, string> = {
    [SyncMode.Auto]: "Auto-sync (symlink dirs)",
    [SyncMode.HalfManual]: "Half-manual (symlink items)",
    [SyncMode.FullManual]: "Full-manual (independent copy)",
  };
  return labels[mode];
}
