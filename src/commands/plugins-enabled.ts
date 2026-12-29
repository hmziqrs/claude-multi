import chalk from "chalk";
import { countEnabled } from "@/commands/labels";
import { failWithHint, requireInstance } from "@/commands/shared";
import { disablePlugin, enablePlugin, getEnabledPlugins, listAvailablePlugins, setEnabledPlugins } from "@/config";
import { print } from "@/output";

function qualifiedPluginId(pluginId: string): string {
  return pluginId.includes("@") ? pluginId : `${pluginId}@claude-plugins-official`;
}

export async function setPluginsEnabled(instanceName: string, pluginIds: string[], enable: boolean): Promise<void> {
  const instance = await requireInstance(instanceName);
  if (pluginIds.length === 0) {
    const verb = enable ? "enable" : "disable";
    failWithHint("✗ No plugins specified", `Usage: claude-multi plugins ${verb} <instance> <plugin-id>...`);
  }

  const currentPlugins = (await getEnabledPlugins(instance.configDir)) ?? {};
  const apply = enable ? enablePlugin : disablePlugin;
  let updated = false;

  for (const pluginId of pluginIds.map(qualifiedPluginId)) {
    if (currentPlugins[pluginId] === enable) {
      print(chalk.yellow(`⚠ Plugin '${pluginId}' is already ${enable ? "enabled" : "disabled"}`));
    } else {
      currentPlugins[pluginId] = enable;
      await apply(instance.configDir, pluginId);
      print(chalk.green(`✓ ${enable ? "Enabled" : "Disabled"} plugin '${pluginId}'`));
      updated = true;
    }
  }

  if (updated) print(chalk.green(`\n✓ Updated plugins for '${instanceName}'`));
}

export async function copyDefaultPlugins(instanceName: string): Promise<void> {
  const [instance, defaultPlugins] = await Promise.all([requireInstance(instanceName), listAvailablePlugins()]);
  if (!defaultPlugins) {
    print(chalk.yellow("No plugins found in default Claude settings"));
    return;
  }

  print(chalk.bold(`\n📋 Copying plugins from default Claude to '${instanceName}'\n`));
  await setEnabledPlugins(instance.configDir, defaultPlugins);

  print(chalk.green(`✓ Copied ${countEnabled(defaultPlugins)} enabled plugins to '${instanceName}'`));
}
