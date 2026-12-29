import chalk from "chalk";
import { countEnabled, enabledMark } from "@/commands/labels";
import { requireInstance } from "@/commands/shared";
import {
  getEnabledPlugins,
  listAvailablePlugins,
  listDefaultPlugins,
  listInstancePlugins,
  listInstances,
  type PluginInfo,
} from "@/config";
import { PluginCategory } from "@/constants";
import { print } from "@/output";

function printEnabledSummary(plugins: Record<string, boolean>): void {
  print(chalk.gray(`  Plugins: ${countEnabled(plugins)} enabled\n`));
  for (const [pluginId, enabled] of Object.entries(plugins)) {
    print(chalk.gray(`    ${enabledMark(enabled)} ${pluginId}`));
  }
}

async function showEnabledByInstance(): Promise<void> {
  const instances = await listInstances();
  print(chalk.bold("\n📋 Enabled Plugins by Instance\n"));

  const defaultPlugins = await listAvailablePlugins();
  if (defaultPlugins) {
    print(chalk.gray(`Default Claude (~/.claude):`));
    printEnabledSummary(defaultPlugins);
    print();
  }

  if (instances.length === 0) {
    print(chalk.yellow("No instances found."));
    return;
  }

  const results = await Promise.all(
    instances.map(async (instance) => ({ instance, plugins: await getEnabledPlugins(instance.configDir) })),
  );
  for (const { instance, plugins } of results) {
    print(chalk.cyan(`${instance.name}:`));
    if (plugins) {
      printEnabledSummary(plugins);
    } else {
      print(chalk.yellow("  No plugins configured"));
    }
    print();
  }
}

export async function showEnabledPlugins(instanceName: string): Promise<void> {
  if (!instanceName) {
    await showEnabledByInstance();
    return;
  }

  const instance = await requireInstance(instanceName);
  const plugins = await getEnabledPlugins(instance.configDir);
  if (!plugins) {
    print(chalk.yellow(`No plugins configured for '${instanceName}'`));
    return;
  }

  print(chalk.bold(`\n📋 Enabled Plugins for '${instanceName}'\n`));
  for (const [pluginId, enabled] of Object.entries(plugins)) {
    print(`${enabledMark(enabled)} ${chalk.cyan(pluginId)}`);
  }
}

function pluginRow(plugin: PluginInfo): string {
  const badge = plugin.hasMcp ? chalk.cyan(" (MCP)") : "";
  return `  ${enabledMark(plugin.enabled)} ${plugin.name}${badge}`;
}

function printDefaultGroup(title: string, plugins: PluginInfo[]): void {
  if (plugins.length === 0) return;
  print(chalk.cyan(title));
  for (const plugin of plugins) print(pluginRow(plugin));
}

export function showDefaultPlugins(): void {
  const plugins = listDefaultPlugins();

  if (plugins.length === 0) {
    print(chalk.yellow("No plugins found in default Claude installation."));
    return;
  }

  print(chalk.bold(`\n📋 Default Plugins (${plugins.length})\n`));

  const internals = plugins.filter((plugin) => plugin.category === PluginCategory.Internal);
  const externals = plugins.filter((plugin) => plugin.category === PluginCategory.External);
  printDefaultGroup("Internal:", internals);
  if (internals.length > 0) print();
  printDefaultGroup("External:", externals);
}

function printInstalledRows(plugins: PluginInfo[]): void {
  for (const plugin of plugins) {
    const tag = plugin.category === PluginCategory.External ? chalk.gray(" [ext]") : "";
    print(`${pluginRow(plugin)}${tag}`);
  }
}

async function showInstalledByInstance(): Promise<void> {
  const instances = await listInstances();
  for (const instance of instances) {
    const plugins = listInstancePlugins(instance.configDir);
    print(chalk.cyan(`${instance.name}:`) + chalk.gray(` ${plugins.length} plugin(s)`));
    printInstalledRows(plugins);
    print();
  }
}

export async function showInstalledPlugins(instanceName: string): Promise<void> {
  if (!instanceName) {
    await showInstalledByInstance();
    return;
  }

  const instance = await requireInstance(instanceName);
  const plugins = listInstancePlugins(instance.configDir);
  if (plugins.length === 0) {
    print(chalk.yellow(`No plugins installed in '${instanceName}'`));
    return;
  }

  print(chalk.bold(`\n📋 Installed Plugins for '${instanceName}' (${plugins.length})\n`));
  printInstalledRows(plugins);
}
