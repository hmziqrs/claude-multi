import { getSyncMode, syncModeLabel, type Instance } from "@/config";
import { SyncMode, availableSyncModeConversions } from "@/constants";
import { ClaudeMultiError, ErrorCode } from "@/errors";
import { resyncLinks } from "@/ink/util/resync-links";
import { SYNC_MODE_ICONS } from "@/ink/util/sync-mode-style";

const FORCE_RESYNC = "force-resync";

export const CANCEL = "cancel";

export function buildSyncOptions(currentMode: SyncMode): { label: string; value: string }[] {
  const options: { label: string; value: string }[] = [];
  if (currentMode === SyncMode.Auto || currentMode === SyncMode.HalfManual) {
    options.push({ label: "⚡ Force re-sync (rebuild symlinks)", value: FORCE_RESYNC });
  }
  for (const mode of availableSyncModeConversions(currentMode)) {
    options.push({ label: `${SYNC_MODE_ICONS[mode]} Convert to ${syncModeLabel(mode)}`, value: mode });
  }
  if (options.length === 0) options.push({ label: "(already at most isolated mode)", value: CANCEL });
  options.push({ label: "Cancel", value: CANCEL });
  return options;
}

export async function applySyncChoice(
  value: string,
  instance: Instance,
  toggleSyncMode: (name: string, mode: SyncMode) => Promise<void>,
): Promise<SyncMode> {
  if (value === FORCE_RESYNC) {
    const current = getSyncMode(instance);
    await resyncLinks(instance.configDir, current);
    return current;
  }
  const target = Object.values(SyncMode).find((mode) => mode === value);
  if (target === undefined) throw new ClaudeMultiError(ErrorCode.INVALID_INPUT, `Invalid sync mode: ${value}`);
  await toggleSyncMode(instance.name, target);
  return target;
}
