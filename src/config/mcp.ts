import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ClaudeMultiError, ErrorCode } from "@/errors";
import { getDefaultClaudeDir } from "./claude-dir";
import { copyDirRecursive, ensureDir } from "./fs";
import { getInstance } from "./instances";
import { getMcpServersFromPlugins } from "./plugin-scan";
import { readClaudeSettings, readSettingsForUpdate, writeClaudeSettings } from "./settings";
import type { McpConfiguration, McpServer } from "./types";

const STANDALONE_MCP_FILES = ["mcp.json", "mcp-servers.json", "claude-mcp.json"];

async function readMcpConfigFile(path: string): Promise<McpConfiguration | null> {
  if (!existsSync(path)) return null;
  try {
    const parsed = JSON.parse(await readFile(path, "utf-8")) as Partial<McpConfiguration>;
    if (parsed.mcpServers && typeof parsed.mcpServers === "object") return parsed as McpConfiguration;
  } catch {}
  return null;
}

async function detectMcpConfigurations(configDir: string): Promise<McpConfiguration | null> {
  const fromSettings = await readMcpConfigFile(join(configDir, "settings.json"));
  if (fromSettings) return { mcpServers: fromSettings.mcpServers };

  for (const mcpFile of STANDALONE_MCP_FILES) {
    const config = await readMcpConfigFile(join(configDir, mcpFile));
    if (config) return config;
  }
  return null;
}

async function mergeIntoSettings(settingsFile: string, mcpConfig: McpConfiguration): Promise<boolean> {
  if (!existsSync(settingsFile)) return false;
  try {
    const settings = JSON.parse(await readFile(settingsFile, "utf-8")) as Record<string, unknown>;
    settings.mcpServers = mcpConfig.mcpServers;
    await writeFile(settingsFile, JSON.stringify(settings, null, 2), "utf-8");
    return true;
  } catch {
    return false;
  }
}

async function writeMcpConfiguration(targetConfigDir: string, mcpConfig: McpConfiguration): Promise<void> {
  if (await mergeIntoSettings(join(targetConfigDir, "settings.json"), mcpConfig)) return;
  await writeFile(join(targetConfigDir, "mcp.json"), JSON.stringify(mcpConfig, null, 2), "utf-8");
}

export async function hasDefaultMcpConfig(): Promise<boolean> {
  return (await detectMcpConfigurations(getDefaultClaudeDir())) !== null;
}

export async function copyMcpServersFromDefault(targetConfigDir: string): Promise<void> {
  const defaultDir = getDefaultClaudeDir();
  ensureDir(targetConfigDir);

  const pluginsDir = join(targetConfigDir, "plugins");
  const defaultPluginsDir = join(defaultDir, "plugins");
  if (existsSync(defaultPluginsDir) && !existsSync(pluginsDir)) {
    await copyDirRecursive(defaultPluginsDir, pluginsDir);
  }

  const mcpConfig = await detectMcpConfigurations(defaultDir);
  if (!mcpConfig) return;

  const existing = await detectMcpConfigurations(targetConfigDir);
  const merged = existing ? { mcpServers: { ...mcpConfig.mcpServers, ...existing.mcpServers } } : mcpConfig;
  await writeMcpConfiguration(targetConfigDir, merged);
}

export async function copyMcpServersBetweenInstances(
  sourceInstanceName: string,
  targetInstanceName: string,
): Promise<void> {
  const [sourceInstance, targetInstance] = await Promise.all([
    getInstance(sourceInstanceName),
    getInstance(targetInstanceName),
  ]);

  if (!sourceInstance) {
    throw new ClaudeMultiError(ErrorCode.INSTANCE_NOT_FOUND, `Source instance '${sourceInstanceName}' not found`);
  }
  if (!targetInstance) {
    throw new ClaudeMultiError(ErrorCode.INSTANCE_NOT_FOUND, `Target instance '${targetInstanceName}' not found`);
  }

  const sourceMcpConfig = await detectMcpConfigurations(sourceInstance.configDir);
  if (!sourceMcpConfig) {
    throw new ClaudeMultiError(
      ErrorCode.MCP_NOT_FOUND,
      `No MCP configurations found in instance '${sourceInstanceName}'`,
    );
  }

  await writeMcpConfiguration(targetInstance.configDir, sourceMcpConfig);
}

export async function listMcpServers(instanceName: string): Promise<Record<string, McpServer> | null> {
  const instance = await getInstance(instanceName);
  if (!instance) {
    throw new ClaudeMultiError(ErrorCode.INSTANCE_NOT_FOUND, `Instance '${instanceName}' not found`);
  }

  const mcpConfig = await detectMcpConfigurations(instance.configDir);
  return mcpConfig?.mcpServers ?? null;
}

export async function getInstanceMcpServers(configDir: string): Promise<{
  fromPlugins: Record<string, McpServer>;
  fromSettings: Record<string, McpServer>;
  all: Record<string, McpServer>;
}> {
  const fromPlugins = getMcpServersFromPlugins(configDir);
  const settings = await readClaudeSettings(configDir);
  const fromSettings = settings?.mcpServers ?? {};
  return { fromPlugins, fromSettings, all: { ...fromSettings, ...fromPlugins } };
}

export async function setCustomMcpServer(configDir: string, name: string, config: McpServer): Promise<void> {
  const settings = await readSettingsForUpdate(configDir);
  settings.mcpServers ??= {};
  settings.mcpServers[name] = config;
  await writeClaudeSettings(configDir, settings);
}

export async function removeCustomMcpServer(configDir: string, name: string): Promise<void> {
  const settings = await readClaudeSettings(configDir);
  if (!settings?.mcpServers || !(name in settings.mcpServers)) return;
  delete settings.mcpServers[name];
  await writeClaudeSettings(configDir, settings);
}
