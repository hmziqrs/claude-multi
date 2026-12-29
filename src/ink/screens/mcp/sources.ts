import { getInstanceMcpServers, listInstancePlugins, type Instance, type McpServer } from "@/config";
import { McpServerType } from "@/constants";

export interface McpSource {
  name: string;
  config: McpServer;
  source: "plugin" | "custom";
  pluginName?: string;
}

export function hasConfigProblem(config: McpServer): boolean {
  if (config.type === McpServerType.Stdio) return !config.command;
  const remote = config.type === McpServerType.Http || config.type === McpServerType.Sse;
  return remote && !config.url;
}

function mapServersToPlugins(configDir: string): Record<string, string> {
  const serverToPlugin: Record<string, string> = {};
  try {
    for (const plugin of listInstancePlugins(configDir)) {
      for (const serverName of plugin.mcpServerNames ?? []) {
        serverToPlugin[serverName] = plugin.name;
      }
    }
  } catch {}
  return serverToPlugin;
}

export function mergeMcpSources(
  fromPlugins: Record<string, McpServer>,
  fromSettings: Record<string, McpServer>,
  serverToPlugin: Record<string, string>,
): McpSource[] {
  const pluginSources = Object.entries(fromPlugins).map(([name, config]): McpSource => {
    return { name, config, source: "plugin", pluginName: serverToPlugin[name] ?? "unknown" };
  });
  const customSources = Object.entries(fromSettings)
    .filter(([name]) => !fromPlugins[name])
    .map(([name, config]): McpSource => ({ name, config, source: "custom" }));
  return [...pluginSources, ...customSources].toSorted((a, b) => a.name.localeCompare(b.name));
}

export async function loadMcpSources(instance: Instance): Promise<McpSource[]> {
  const { fromPlugins, fromSettings } = await getInstanceMcpServers(instance.configDir);
  return mergeMcpSources(fromPlugins, fromSettings, mapServersToPlugins(instance.configDir));
}

export function parseServerConfig(value: string): McpServer {
  const raw = JSON.parse(value) as unknown;
  if (typeof raw !== "object" || raw === null || !("type" in raw)) {
    throw new Error("Config must be a JSON object with a 'type' field");
  }
  return raw as McpServer;
}
