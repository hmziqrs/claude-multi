import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ClaudeMultiError, ErrorCode, toMessage } from "@/errors";
import { writeJsonFileAtomic } from "@/util/json-file";
import { MARKETPLACE_REL } from "./plugin-scan";

interface InstalledPluginEntry {
  scope: string;
  installPath: string;
  version: string;
  installedAt: string;
  lastUpdated: string;
}

interface InstalledPluginsFile {
  version: number;
  plugins: Record<string, InstalledPluginEntry[]>;
}

function registryFile(configDir: string): string {
  return join(configDir, "plugins", "installed_plugins.json");
}

function registryKey(pluginId: string): string {
  return `${pluginId}@claude-plugins-official`;
}

function isRegistry(raw: unknown): raw is InstalledPluginsFile {
  if (typeof raw !== "object" || raw === null) return false;
  const { plugins } = raw as Partial<InstalledPluginsFile>;
  return typeof plugins === "object" && plugins !== null && !Array.isArray(plugins);
}

export function readInstalledPlugins(configDir: string): InstalledPluginsFile {
  const filePath = registryFile(configDir);
  if (!existsSync(filePath)) return { version: 2, plugins: {} };

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(filePath, "utf-8"));
  } catch (err: unknown) {
    throw new ClaudeMultiError(
      ErrorCode.CONFIG_CORRUPTED,
      `Plugin registry file ${filePath} is corrupted: ${toMessage(err)}`,
      { cause: err },
    );
  }
  if (!isRegistry(raw)) {
    throw new ClaudeMultiError(ErrorCode.CONFIG_CORRUPTED, `Plugin registry file ${filePath} has an unexpected shape`, {
      cause: raw,
    });
  }
  return raw;
}

export function isPluginRegistered(registry: InstalledPluginsFile, pluginId: string): boolean {
  return registryKey(pluginId) in registry.plugins;
}

export async function registerPlugin(configDir: string, pluginId: string): Promise<void> {
  const data = readInstalledPlugins(configDir);
  const otherScopes = (data.plugins[registryKey(pluginId)] ?? []).filter((entry) => entry.scope !== "user");
  data.plugins[registryKey(pluginId)] = [
    ...otherScopes,
    {
      scope: "user",
      installPath: join(configDir, MARKETPLACE_REL),
      version: "1.0.0",
      installedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    },
  ];
  await writeJsonFileAtomic(registryFile(configDir), data);
}

export async function unregisterPlugin(configDir: string, pluginId: string): Promise<void> {
  const data = readInstalledPlugins(configDir);
  delete data.plugins[registryKey(pluginId)];
  await writeJsonFileAtomic(registryFile(configDir), data);
}
