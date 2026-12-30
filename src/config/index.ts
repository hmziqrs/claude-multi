export {
  clearTestDefaultClaudeDir,
  hasDefaultClaudeConfig,
  overlapsDefaultClaudeDir,
  setTestDefaultClaudeDir,
} from "./claude-dir";
export { copyAllFromDefault } from "./copy";
export { detectBrokenSymlinks, isHalfManualSync, isPluginsSymlinked } from "./inspect";
export { initializeInstanceState, mergeProviderEnv, syncProviderTemplateForInstance } from "./instance-setup";
export { addInstance, getInstance, listInstances, removeInstance, updateInstanceSyncMode } from "./instances";
export { findMcpProblem } from "./mcp-problem";
export {
  copyMcpServersBetweenInstances,
  copyMcpServersFromDefault,
  getInstanceMcpServers,
  hasDefaultMcpConfig,
  listMcpServers,
  removeCustomMcpServer,
  setCustomMcpServer,
} from "./mcp";
export { copySelectedPlugins, copySinglePlugin, removeSinglePlugin } from "./plugin-install";
export {
  detectMcpCollisions,
  getMcpServersFromPlugins,
  listDefaultPlugins,
  scanPluginsFromDir as listInstancePlugins,
  scanPluginsFromDir,
} from "./plugin-scan";
export {
  copySettingsFromDefault,
  disablePlugin,
  enablePlugin,
  getEnabledPlugins,
  listAvailablePlugins,
  readClaudeSettings,
  setEnabledPlugins,
  writeClaudeSettings,
} from "./settings";
export { clearTestConfigDir, setTestConfigDir } from "./location";
export { loadConfig, migrateStoredInstances, retryFailedMigration, saveConfigAtomic } from "./store";
export { halfSyncPluginsAndSkills, syncPluginsAndSkills, unsyncPluginsAndSkills } from "./sync";
export { getSyncMode, syncModeLabel } from "./sync-mode";
export type { Config, Instance, McpLookup, McpServer, MigrationMeta, PluginInfo } from "./types";
