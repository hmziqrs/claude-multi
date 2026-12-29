import { SyncMode } from "@/constants";

export const SYNC_MODE_COLORS: Record<SyncMode, string> = {
  [SyncMode.Auto]: "green",
  [SyncMode.HalfManual]: "cyan",
  [SyncMode.FullManual]: "yellow",
};

export const SYNC_MODE_ICONS: Record<SyncMode, string> = {
  [SyncMode.Auto]: "⚡",
  [SyncMode.HalfManual]: "🔗",
  [SyncMode.FullManual]: "📦",
};

export const SYNC_MODE_PULSES: Record<SyncMode, string[]> = {
  [SyncMode.Auto]: ["●", "◉", "●"],
  [SyncMode.HalfManual]: ["◐", "◑", "◐"],
  [SyncMode.FullManual]: ["○", "◌", "○"],
};
