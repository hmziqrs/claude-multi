import { failWith } from "@/commands/shared";
import { SYNC_MODE_ORDER, SyncMode } from "@/constants";

export interface SyncModeOptions {
  autoSync?: boolean;
  manual?: boolean;
  halfManual?: boolean;
  syncMode?: string;
}

function parseSyncMode(value: string): SyncMode {
  const mode = SYNC_MODE_ORDER.find((candidate) => candidate === value);
  return mode ?? failWith(`✗ Invalid sync mode '${value}'. Use: ${SYNC_MODE_ORDER.join(", ")}`);
}

export function resolveSyncMode(options: SyncModeOptions): SyncMode {
  const flags = [options.syncMode, options.autoSync, options.halfManual, options.manual];
  if (flags.filter(Boolean).length > 1) {
    failWith("✗ Conflicting sync mode flags. Use only one of: --sync-mode, --auto-sync, --half-manual, --manual");
  }
  if (options.syncMode) return parseSyncMode(options.syncMode);
  if (options.halfManual) return SyncMode.HalfManual;
  if (options.manual) return SyncMode.FullManual;
  return SyncMode.Auto;
}
