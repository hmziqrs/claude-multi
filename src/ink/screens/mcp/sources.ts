import { getInstanceMcpServers, listInstancePlugins, type Instance, type McpServer } from "@/config";
import { ClaudeMultiError, ErrorCode } from "@/errors";

export interface McpSource {
  name: string;
  config: McpServer;
  source: "plugin" | "custom";
  pluginName?: string;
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
  fromUser: Record<string, McpServer>,
  serverToPlugin: Record<string, string>,
): McpSource[] {
  const pluginSources = Object.entries(fromPlugins).map(([name, config]): McpSource => {
    return { name, config, source: "plugin", pluginName: serverToPlugin[name] ?? "unknown" };
  });
  const customSources = Object.entries(fromUser)
    .filter(([name]) => !fromPlugins[name])
    .map(([name, config]): McpSource => ({ name, config, source: "custom" }));
  return [...pluginSources, ...customSources].toSorted((a, b) => a.name.localeCompare(b.name));
}

export async function loadMcpSources(instance: Instance): Promise<McpSource[]> {
  const { fromPlugins, fromUser } = await getInstanceMcpServers(instance.configDir);
  return mergeMcpSources(fromPlugins, fromUser, mapServersToPlugins(instance.configDir));
}

export function parseServerConfig(value: string): McpServer {
  const raw = JSON.parse(value) as unknown;
  if (typeof raw !== "object" || raw === null || !("type" in raw)) {
    throw new ClaudeMultiError(ErrorCode.INVALID_INPUT, "Config must be a JSON object with a 'type' field");
  }
  return raw as McpServer;
}
