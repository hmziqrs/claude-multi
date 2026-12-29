export const MigrationStatus = {
  Completed: "completed",
  Failed: "failed",
  Pending: "pending",
} as const;
export type MigrationStatus = (typeof MigrationStatus)[keyof typeof MigrationStatus];

export const PluginCategory = {
  Internal: "internal",
  External: "external",
} as const;
export type PluginCategory = (typeof PluginCategory)[keyof typeof PluginCategory];

export const McpServerType = {
  Stdio: "stdio",
  Http: "http",
  Sse: "sse",
} as const;
export type McpServerType = (typeof McpServerType)[keyof typeof McpServerType];

export const CopyOption = {
  None: "none",
  Settings: "settings",
  SettingsAndMcp: "settings+mcp",
  SelectPlugins: "select-plugins",
  All: "all",
  Mcp: "mcp",
} as const;
export type CopyOption = (typeof CopyOption)[keyof typeof CopyOption];

export const SyncMode = {
  Auto: "auto",
  HalfManual: "half-manual",
  FullManual: "full-manual",
} as const;
export type SyncMode = (typeof SyncMode)[keyof typeof SyncMode];

export const SYNC_MODE_ORDER: readonly SyncMode[] = [SyncMode.Auto, SyncMode.HalfManual, SyncMode.FullManual];

export function canConvertSyncMode(from: SyncMode, to: SyncMode): boolean {
  return SYNC_MODE_ORDER.indexOf(to) > SYNC_MODE_ORDER.indexOf(from);
}

export function availableSyncModeConversions(current: SyncMode): SyncMode[] {
  const idx = SYNC_MODE_ORDER.indexOf(current);
  return SYNC_MODE_ORDER.slice(idx + 1);
}

export const PluginAction = {
  List: "list",
  Enable: "enable",
  Disable: "disable",
  Install: "install",
  Remove: "remove",
  Copy: "copy",
  ListDefaults: "list-defaults",
  ListInstalled: "list-installed",
  CheckCollisions: "check-collisions",
} as const;
export type PluginAction = (typeof PluginAction)[keyof typeof PluginAction];

export const McpAction = {
  List: "list",
  Copy: "copy",
  Verify: "verify",
} as const;
export type McpAction = (typeof McpAction)[keyof typeof McpAction];
