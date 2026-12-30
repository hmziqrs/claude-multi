import chalk from "chalk";
import prompts from "prompts";
import { exitWithCode, failWith, failWithHint, requireInstance } from "@/commands/shared";
import {
  copySelectedPlugins,
  detectMcpCollisions,
  isHalfManualSync,
  isPluginsSymlinked,
  listDefaultPlugins,
  listInstancePlugins,
  removeSinglePlugin,
  type Instance,
} from "@/config";
import { print, printError } from "@/output";

const INSTALL_USAGE = "Usage: claude-multi plugins install <instance> <plugin-id>...";
const REMOVE_USAGE = "Usage: claude-multi plugins remove <instance> <plugin-id>...";
const COLLISIONS_USAGE = "Usage: claude-multi plugins check-collisions <instance> <plugin-id>...";

function requireNamedInstance(instanceName: string, usage: string): Promise<Instance> {
  if (!instanceName) failWithHint("✗ Instance name required", usage);
  return requireInstance(instanceName);
}

function requireIsolatedPlugins(configDir: string): void {
  if (isPluginsSymlinked(configDir)) {
    failWith("✗ Instance has auto-sync enabled (symlinked plugins). Disable auto-sync first.");
  }
  if (isHalfManualSync(configDir)) {
    failWith("✗ Instance has half-manual sync (individually symlinked plugins). Switch to full-manual first.");
  }
}

function selectDefaultPlugins(pluginIds: string[]): Parameters<typeof copySelectedPlugins>[1] {
  const defaults = listDefaultPlugins();
  return pluginIds.map((id) => {
    const plugin =
      defaults.find((candidate) => candidate.id === id) ??
      failWith(`✗ Plugin '${id}' not found in default installation`);
    return { id, category: plugin.category };
  });
}

function warnAboutCollisions(configDir: string, pluginIds: string[]): void {
  const collisions = detectMcpCollisions(configDir, pluginIds);
  if (collisions.length === 0) return;

  print(chalk.yellow("\n⚠ MCP server name collisions detected:\n"));
  for (const collision of collisions) {
    print(chalk.yellow(`  • ${collision.serverName}: conflicts with existing server`));
  }
  print();
}

export async function installPlugins(instanceName: string, pluginIds: string[]): Promise<void> {
  const instance = await requireNamedInstance(instanceName, INSTALL_USAGE);
  requireIsolatedPlugins(instance.configDir);
  if (pluginIds.length === 0) failWithHint("✗ No plugins specified", INSTALL_USAGE);

  const selections = selectDefaultPlugins(pluginIds);
  warnAboutCollisions(instance.configDir, pluginIds);

  await copySelectedPlugins(instance.configDir, selections);
  print(chalk.green(`✓ Installed ${selections.length} plugin(s) to '${instanceName}'`));
}

async function confirmRemoval(instanceName: string, pluginIds: string[]): Promise<boolean> {
  if (!process.stdin.isTTY) failWithHint("✗ Confirmation required", "Pass --force to remove without a prompt");
  const { confirmed } = await prompts({
    type: "confirm",
    name: "confirmed",
    message: `Remove ${pluginIds.join(", ")} from '${instanceName}'?`,
    initial: false,
  });
  return Boolean(confirmed);
}

export async function removePlugins(instanceName: string, pluginIds: string[], force: boolean): Promise<void> {
  const instance = await requireNamedInstance(instanceName, REMOVE_USAGE);
  requireIsolatedPlugins(instance.configDir);
  if (pluginIds.length === 0) failWithHint("✗ No plugins specified", REMOVE_USAGE);

  const installed = new Map(listInstancePlugins(instance.configDir).map((plugin) => [plugin.id, plugin]));
  const unknown = pluginIds.filter((id) => !installed.has(id));
  for (const id of unknown) printError(chalk.red(`✗ Plugin '${id}' not installed in '${instanceName}'`));

  const known = pluginIds.flatMap((id) => installed.get(id) ?? []);
  const knownIds = known.map((plugin) => plugin.id);
  if (known.length > 0 && !force && !(await confirmRemoval(instanceName, knownIds))) {
    print(chalk.gray("Removal cancelled."));
  } else {
    for (const { id, category } of known) {
      await removeSinglePlugin(instance.configDir, id, category);
      print(chalk.green(`✓ Removed plugin '${id}' from '${instanceName}'`));
    }
  }
  if (unknown.length > 0) exitWithCode(1);
}

export async function checkPluginCollisions(instanceName: string, pluginIds: string[]): Promise<void> {
  const instance = await requireNamedInstance(instanceName, COLLISIONS_USAGE);
  if (pluginIds.length === 0) failWith("✗ No plugins specified");

  const collisions = detectMcpCollisions(instance.configDir, pluginIds);
  if (collisions.length === 0) {
    print(chalk.green("✓ No MCP server name collisions detected"));
    return;
  }

  print(chalk.yellow(`\n⚠ ${collisions.length} collision(s) detected:\n`));
  for (const collision of collisions) print(chalk.yellow(`  • ${collision.serverName}`));
  exitWithCode(1);
}
