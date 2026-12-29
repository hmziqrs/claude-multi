import type { PluginInfo } from "@/config";
import { PluginCategory } from "@/constants";
import { LEGACY_INSTANCE_VERSION } from "@/migration";

export function formatPluginLabel(plugin: PluginInfo, opts?: { showCategory?: boolean }): string {
  const mcp = plugin.hasMcp ? " (MCP)" : "";
  const cat = opts?.showCategory && plugin.category === PluginCategory.External ? " [ext]" : "";
  return `${plugin.name}${mcp}${cat}`;
}

export function formatCreatedVersion(version: string): string {
  return version === LEGACY_INSTANCE_VERSION ? "before version tracking" : version;
}
