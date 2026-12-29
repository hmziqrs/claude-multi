import { existsSync, readdirSync, readFileSync, type Dirent } from "node:fs";
import { join } from "node:path";
import chalk from "chalk";
import { PluginCategory } from "@/constants";
import { printError } from "@/output";
import { getDefaultClaudeDir } from "./claude-dir";
import type { McpServer, PluginInfo } from "./types";

export const MARKETPLACE_REL = "plugins/marketplaces/claude-plugins-official";

const PLUGIN_CATEGORIES = [PluginCategory.Internal, PluginCategory.External];

export function pluginCategoryDir(baseDir: string, category: PluginCategory): string {
  const subDir = category === PluginCategory.Internal ? "plugins" : "external_plugins";
  return join(baseDir, MARKETPLACE_REL, subDir);
}

function listPluginFolders(dir: string): Dirent[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory());
}

function readMcpJsonFile(mcpPath: string): Record<string, McpServer> {
  try {
    const raw = JSON.parse(readFileSync(mcpPath, "utf-8")) as Record<string, unknown>;
    if (raw.mcpServers && typeof raw.mcpServers === "object") {
      return raw.mcpServers as Record<string, McpServer>;
    }
    const servers: Record<string, McpServer> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (value && typeof value === "object") servers[key] = value as McpServer;
    }
    return servers;
  } catch {
    return {};
  }
}

export function getMcpServersFromPlugins(configDir: string): Record<string, McpServer> {
  const result: Record<string, McpServer> = {};

  for (const category of PLUGIN_CATEGORIES) {
    const dir = pluginCategoryDir(configDir, category);
    for (const folder of listPluginFolders(dir)) {
      const mcpFile = join(dir, folder.name, ".mcp.json");
      if (existsSync(mcpFile)) Object.assign(result, readMcpJsonFile(mcpFile));
    }
  }

  return result;
}

export function detectMcpCollisions(
  configDir: string,
  newPluginIds: string[],
): Array<{ serverName: string; existingSource: string; newSource: string }> {
  const existingServers = getMcpServersFromPlugins(configDir);
  const defaultDir = getDefaultClaudeDir();

  return newPluginIds.flatMap((pluginId) =>
    PLUGIN_CATEGORIES.map((category) => join(pluginCategoryDir(defaultDir, category), pluginId, ".mcp.json"))
      .filter((mcpFile) => existsSync(mcpFile))
      .flatMap((mcpFile) => Object.keys(readMcpJsonFile(mcpFile)))
      .filter((serverName) => existingServers[serverName])
      .map((serverName) => ({ serverName, existingSource: "installed plugin", newSource: pluginId })),
  );
}

function readPluginMeta(pluginPath: string, folderName: string): { name: string; description: string } {
  const info = { name: folderName, description: "" };
  const metaFile = join(pluginPath, ".claude-plugin", "plugin.json");
  if (!existsSync(metaFile)) return info;

  try {
    const meta = JSON.parse(readFileSync(metaFile, "utf-8")) as { name?: string; description?: string };
    if (meta.name) info.name = meta.name;
    if (meta.description) info.description = meta.description;
  } catch {
    printError(chalk.yellow(`Warning: Could not parse plugin metadata for ${folderName}`));
  }
  return info;
}

function scanPluginDir(
  baseDir: string,
  category: PluginCategory,
  enabledPlugins: Record<string, boolean>,
): PluginInfo[] {
  const dir = pluginCategoryDir(baseDir, category);
  return listPluginFolders(dir).map((folder) => {
    const pluginPath = join(dir, folder.name);
    const { name, description } = readPluginMeta(pluginPath, folder.name);
    const mcpFile = join(pluginPath, ".mcp.json");
    const hasMcp = existsSync(mcpFile);
    return {
      id: folder.name,
      name,
      description,
      category,
      hasMcp,
      mcpServerNames: hasMcp ? Object.keys(readMcpJsonFile(mcpFile)) : undefined,
      enabled: enabledPlugins[`${folder.name}@claude-plugins-official`] === true,
      isSymlink: false,
    };
  });
}

function readEnabledPluginsSync(baseDir: string): Record<string, boolean> {
  const settingsFile = join(baseDir, "settings.json");
  if (!existsSync(settingsFile)) return {};
  try {
    const settings = JSON.parse(readFileSync(settingsFile, "utf-8")) as { enabledPlugins?: Record<string, boolean> };
    if (settings.enabledPlugins) return settings.enabledPlugins;
  } catch {
    printError(chalk.yellow("Warning: Could not read settings.json for enabled plugins"));
  }
  return {};
}

export function scanPluginsFromDir(baseDir: string): PluginInfo[] {
  const enabledPlugins = readEnabledPluginsSync(baseDir);
  return PLUGIN_CATEGORIES.flatMap((category) => scanPluginDir(baseDir, category, enabledPlugins)).toSorted((a, b) =>
    a.name.localeCompare(b.name),
  );
}

export function listDefaultPlugins(): PluginInfo[] {
  return scanPluginsFromDir(getDefaultClaudeDir());
}
