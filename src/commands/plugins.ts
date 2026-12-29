import type { Command } from "commander";
import { copyDefaultPlugins, setPluginsEnabled } from "@/commands/plugins-enabled";
import { checkPluginCollisions, installPlugins, removePlugins } from "@/commands/plugins-install";
import { showDefaultPlugins, showEnabledPlugins, showInstalledPlugins } from "@/commands/plugins-list";
import { failWithHint, runGuarded } from "@/commands/shared";
import { PluginAction } from "@/constants";

type PluginHandler = (instanceName: string, pluginIds: string[]) => void | Promise<void>;

const HANDLERS: Record<PluginAction, PluginHandler> = {
  [PluginAction.List]: showEnabledPlugins,
  [PluginAction.Enable]: (instanceName, pluginIds) => setPluginsEnabled(instanceName, pluginIds, true),
  [PluginAction.Disable]: (instanceName, pluginIds) => setPluginsEnabled(instanceName, pluginIds, false),
  [PluginAction.Copy]: copyDefaultPlugins,
  [PluginAction.Install]: installPlugins,
  [PluginAction.Remove]: removePlugins,
  [PluginAction.ListDefaults]: showDefaultPlugins,
  [PluginAction.ListInstalled]: showInstalledPlugins,
  [PluginAction.CheckCollisions]: checkPluginCollisions,
};

function isPluginAction(action: string): action is PluginAction {
  return Object.values<string>(PluginAction).includes(action);
}

function pluginsCommand(action: string, instanceName: string, pluginIds: string[]): void | Promise<void> {
  if (!isPluginAction(action)) {
    failWithHint(
      `✗ Unknown action: ${action}`,
      "Available actions: list, enable, disable, copy, install, remove, list-defaults, list-installed, check-collisions",
    );
  }
  return HANDLERS[action](instanceName, pluginIds);
}

export function registerPlugins(program: Command): void {
  program
    .command("plugins")
    .description("Manage plugins for instances")
    .argument(
      "[action]",
      "Action to perform (list, enable, disable, copy, install, remove, list-defaults, list-installed, check-collisions)",
      "list",
    )
    .argument("[instance]", "Instance name (for list/enable/disable/install/remove)", "")
    .argument("[plugins...]", "Plugin IDs", [])
    .action((action: string, instanceName: string, pluginIds: string[]) =>
      runGuarded(() => pluginsCommand(action, instanceName, pluginIds)),
    );
}
