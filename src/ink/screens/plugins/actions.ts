import {
  copySelectedPlugins,
  disablePlugin,
  enablePlugin,
  listDefaultPlugins,
  listInstancePlugins,
  removeSinglePlugin,
  type PluginInfo,
} from "@/config";
import { PluginAction, PluginCategory } from "@/constants";

export type ChangeAction =
  typeof PluginAction.Install | typeof PluginAction.Remove | typeof PluginAction.Enable | typeof PluginAction.Disable;

export type MenuAction = ChangeAction | typeof PluginAction.List;

interface PluginChange {
  configDir: string;
  instanceName: string;
  selectedIds: string[];
  plugins: PluginInfo[];
}

export const PICKER_COPY: Record<ChangeAction, { prompt: string; empty: string }> = {
  install: { prompt: "Select plugins to install:", empty: "All default plugins already installed." },
  remove: { prompt: "Select plugins to remove:", empty: "No plugins installed to remove." },
  enable: { prompt: "Select plugins to enable:", empty: "All installed plugins are already enabled." },
  disable: { prompt: "Select plugins to disable:", empty: "All installed plugins are already disabled." },
};

export function pickablePlugins(action: ChangeAction, plugins: PluginInfo[]): PluginInfo[] {
  if (action === PluginAction.Enable) return plugins.filter((p) => !p.enabled);
  if (action === PluginAction.Disable) return plugins.filter((p) => p.enabled);
  return plugins;
}

export function loadPlugins(action: MenuAction, configDir: string): PluginInfo[] {
  if (action !== PluginAction.Install) return listInstancePlugins(configDir);
  const defaults = listDefaultPlugins();
  const installedIds = new Set(listInstancePlugins(configDir).map((p) => p.id));
  return defaults.filter((p) => !installedIds.has(p.id));
}

function categoryOf(plugins: PluginInfo[], id: string): PluginCategory {
  return plugins.find((p) => p.id === id)?.category ?? PluginCategory.External;
}

async function install({ configDir, instanceName, selectedIds }: PluginChange): Promise<string> {
  const defaults = listDefaultPlugins();
  const selections = selectedIds.map((id) => ({ id, category: categoryOf(defaults, id) }));
  await copySelectedPlugins(configDir, selections);
  return `Installed ${selections.length} plugin(s) to '${instanceName}'`;
}

async function remove({ configDir, instanceName, selectedIds, plugins }: PluginChange): Promise<string> {
  for (const id of selectedIds) {
    await removeSinglePlugin(configDir, id, categoryOf(plugins, id));
  }
  return `Removed ${selectedIds.length} plugin(s) from '${instanceName}'`;
}

async function setEnabled(
  toggle: (configDir: string, pluginId: string) => Promise<void>,
  { configDir, selectedIds }: PluginChange,
): Promise<void> {
  for (const id of selectedIds) {
    await toggle(configDir, `${id}@claude-plugins-official`);
  }
}

export async function applyPluginChange(action: ChangeAction, change: PluginChange): Promise<string> {
  if (action === PluginAction.Install) return install(change);
  if (action === PluginAction.Remove) return remove(change);
  const enabling = action === PluginAction.Enable;
  await setEnabled(enabling ? enablePlugin : disablePlugin, change);
  return `${enabling ? "Enabled" : "Disabled"} ${change.selectedIds.length} plugin(s) for '${change.instanceName}'`;
}
