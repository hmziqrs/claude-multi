import type { McpServerType, MigrationStatus, PluginCategory, SyncMode } from "@/constants";

export interface McpServer {
  type: McpServerType;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  url?: string;
  headers?: Record<string, string>;
}

export type McpServers = Record<string, McpServer>;

export interface McpLookup {
  servers: McpServers;
  unloadedFile: string | null;
  stateFile: string;
}

export interface ClaudeSettings {
  enabledPlugins?: Record<string, boolean>;
}

export interface Instance {
  name: string;
  configDir: string;
  binaryPath: string;
  createdAt: string;
  autoSync?: boolean;
  syncMode?: SyncMode;
  createdWithVersion: string;
  providerTemplate?: string;
  providerRegion?: string;
}

export interface Config {
  instances: Instance[];
  version: string;
  migrationMeta?: MigrationMeta;
  instanceMigrationVersion?: string;
}

export interface MigrationMeta {
  lastMigrationAt?: string;
  migratedFromVersion?: string;
  migrationStatus: MigrationStatus;
  failureInfo?: {
    failedAt: string;
    error: string;
    step: string;
    instanceName?: string;
    canRetry: boolean;
  };
}

export interface PluginInfo {
  id: string;
  name: string;
  description: string;
  category: PluginCategory;
  hasMcp: boolean;
  mcpServerNames?: string[];
  enabled: boolean;
  isSymlink: boolean;
}
