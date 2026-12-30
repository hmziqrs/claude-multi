import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { ClaudeMultiError, ErrorCode, toMessage } from "@/errors";
import { writeJsonFileAtomic } from "@/util/json-file";
import { getDefaultClaudeDir } from "./claude-dir";
import { copyDirRecursive, ensureDir } from "./fs";
import { initializeInstanceState } from "./instance-setup";
import { getInstance } from "./instances";
import { getMcpServersFromPlugins } from "./plugin-scan";
import type { McpLookup, McpServer, McpServers } from "./types";

const LEGACY_MCP_FILES = ["settings.json", "mcp.json", "mcp-servers.json", "claude-mcp.json"];

function instanceStateFile(configDir: string): string {
  return join(configDir, ".claude.json");
}

function defaultStateFile(): string {
  return `${getDefaultClaudeDir()}.json`;
}

async function readServersFrom(path: string): Promise<McpServers | null> {
  if (!existsSync(path)) return null;
  try {
    const { mcpServers } = JSON.parse(await readFile(path, "utf-8")) as { mcpServers?: McpServers };
    return mcpServers && typeof mcpServers === "object" ? mcpServers : null;
  } catch {
    return null;
  }
}

async function findMcpServers(configDir: string, stateFile: string): Promise<McpLookup | null> {
  const loaded = await readServersFrom(stateFile);
  if (loaded) return { servers: loaded, unloadedFile: null, stateFile };

  for (const name of LEGACY_MCP_FILES) {
    const unloadedFile = join(configDir, name);
    const servers = await readServersFrom(unloadedFile);
    if (servers) return { servers, unloadedFile, stateFile };
  }
  return null;
}

function findInstanceServers(configDir: string): Promise<McpLookup | null> {
  return findMcpServers(configDir, instanceStateFile(configDir));
}

async function findDefaultServers(): Promise<McpServers | null> {
  const lookup = await findMcpServers(getDefaultClaudeDir(), defaultStateFile());
  return lookup && Object.keys(lookup.servers).length > 0 ? lookup.servers : null;
}

async function readStateForUpdate(stateFile: string): Promise<Record<string, unknown>> {
  try {
    return JSON.parse(await readFile(stateFile, "utf-8")) as Record<string, unknown>;
  } catch (err: unknown) {
    throw new ClaudeMultiError(ErrorCode.CONFIG_CORRUPTED, `${stateFile} is corrupted: ${toMessage(err)}`, {
      cause: err,
    });
  }
}

async function writeMcpServers(configDir: string, mcpServers: McpServers): Promise<void> {
  await initializeInstanceState(configDir);
  const stateFile = instanceStateFile(configDir);
  await writeJsonFileAtomic(stateFile, { ...(await readStateForUpdate(stateFile)), mcpServers });
}

export async function hasDefaultMcpConfig(): Promise<boolean> {
  return (await findDefaultServers()) !== null;
}

export async function copyMcpServersFromDefault(targetConfigDir: string): Promise<boolean> {
  const defaultDir = getDefaultClaudeDir();
  ensureDir(targetConfigDir);

  const pluginsDir = join(targetConfigDir, "plugins");
  const defaultPluginsDir = join(defaultDir, "plugins");
  if (existsSync(defaultPluginsDir) && !existsSync(pluginsDir)) {
    await copyDirRecursive(defaultPluginsDir, pluginsDir);
  }

  const defaults = await findDefaultServers();
  if (!defaults) return false;

  const existing = await findInstanceServers(targetConfigDir);
  await writeMcpServers(targetConfigDir, { ...defaults, ...existing?.servers });
  return true;
}

export async function copyMcpServersBetweenInstances(
  sourceInstanceName: string,
  targetInstanceName: string,
): Promise<string[]> {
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

  const source = await findInstanceServers(sourceInstance.configDir);
  if (!source) {
    throw new ClaudeMultiError(
      ErrorCode.MCP_NOT_FOUND,
      `No MCP configurations found in instance '${sourceInstanceName}'`,
    );
  }

  const existing = (await findInstanceServers(targetInstance.configDir))?.servers ?? {};
  await writeMcpServers(targetInstance.configDir, { ...source.servers, ...existing });
  return Object.entries(source.servers)
    .filter(([name, server]) => Object.hasOwn(existing, name) && !isDeepStrictEqual(existing[name], server))
    .map(([name]) => name);
}

export async function listMcpServers(instanceName: string): Promise<McpLookup | null> {
  const instance = await getInstance(instanceName);
  if (!instance) {
    throw new ClaudeMultiError(ErrorCode.INSTANCE_NOT_FOUND, `Instance '${instanceName}' not found`);
  }

  return findInstanceServers(instance.configDir);
}

export async function getInstanceMcpServers(configDir: string): Promise<{
  fromPlugins: McpServers;
  fromUser: McpServers;
  all: McpServers;
}> {
  const fromPlugins = getMcpServersFromPlugins(configDir);
  const fromUser = (await findInstanceServers(configDir))?.servers ?? {};
  return { fromPlugins, fromUser, all: { ...fromUser, ...fromPlugins } };
}

export async function setCustomMcpServer(configDir: string, name: string, config: McpServer): Promise<void> {
  const current = await findInstanceServers(configDir);
  await writeMcpServers(configDir, { ...current?.servers, [name]: config });
}

export async function removeCustomMcpServer(configDir: string, name: string): Promise<void> {
  const current = await findInstanceServers(configDir);
  if (!current || !(name in current.servers)) return;
  const remaining = Object.entries(current.servers).filter(([server]) => server !== name);
  await writeMcpServers(configDir, Object.fromEntries(remaining));
}
