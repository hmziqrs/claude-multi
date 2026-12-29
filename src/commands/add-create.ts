import chalk from "chalk";
import { delimiter, dirname } from "node:path";
import type { CopySelection } from "@/commands/add-copy";
import type { ProviderSelection } from "@/commands/add-provider";
import {
  addInstance,
  copyAllFromDefault,
  copyMcpServersFromDefault,
  copySettingsFromDefault,
  halfSyncPluginsAndSkills,
  initializeInstanceState,
  mergeProviderEnv,
  removeInstance,
  syncPluginsAndSkills,
  type Instance,
} from "@/config";
import { SyncMode } from "@/constants";
import { toMessage } from "@/errors";
import { print, printError } from "@/output";
import { createWrapper, removeWrapper } from "@/wrapper";

interface InstanceContents {
  copy: CopySelection;
  syncMode: SyncMode;
  provider: ProviderSelection | undefined;
}

const COPIED_ALL_MESSAGES: Record<SyncMode, string> = {
  [SyncMode.Auto]: "✓ Copied all files with auto-sync (plugins/skills symlinked)",
  [SyncMode.HalfManual]: "✓ Copied all files with half-manual sync (individual plugins/skills symlinked)",
  [SyncMode.FullManual]: "✓ Copied all files from default Claude (full-manual mode)",
};

async function linkDefaultPlugins(configDir: string, syncMode: SyncMode): Promise<void> {
  if (syncMode === SyncMode.Auto) await syncPluginsAndSkills(configDir);
  if (syncMode === SyncMode.HalfManual) await halfSyncPluginsAndSkills(configDir);
}

async function copyDefaultMcpServers(configDir: string, syncMode: SyncMode): Promise<void> {
  try {
    await linkDefaultPlugins(configDir, syncMode);
    const copied = await copyMcpServersFromDefault(configDir);
    print(
      copied
        ? chalk.green("✓ Copied MCP server configurations")
        : chalk.yellow("⚠ The default Claude config has no MCP servers to copy"),
    );
  } catch (error: unknown) {
    print(chalk.yellow(`⚠ Warning: ${toMessage(error)}`));
  }
}

async function copyFromDefault(configDir: string, copy: CopySelection, syncMode: SyncMode): Promise<void> {
  if (copy.allFiles) {
    await copyAllFromDefault(configDir, syncMode);
    print(chalk.green(COPIED_ALL_MESSAGES[syncMode]));
  } else if (copy.settings) {
    await copySettingsFromDefault(configDir);
    print(chalk.green("✓ Copied settings.json"));
  }
  if (copy.mcpServers) await copyDefaultMcpServers(configDir, syncMode);
}

async function applyProvider(configDir: string, { template, apiKey }: ProviderSelection): Promise<void> {
  await mergeProviderEnv(configDir, template, apiKey);
  print(chalk.green(`✓ Applied ${template.displayName} template`));
  if (template.warning) printError(chalk.yellow(`⚠ ${template.warning}`));
}

async function populateInstance(instance: Instance, { copy, syncMode, provider }: InstanceContents): Promise<void> {
  await createWrapper(instance);
  await initializeInstanceState(instance.configDir);
  await copyFromDefault(instance.configDir, copy, syncMode);
  if (provider) await applyProvider(instance.configDir, provider);
}

export async function createInstance(instance: Instance, contents: InstanceContents): Promise<void> {
  await addInstance(instance);
  try {
    await populateInstance(instance, contents);
  } catch (err: unknown) {
    await removeInstance(instance.name).catch(() => {});
    removeWrapper(instance.binaryPath);
    throw err;
  }
}

function printRunHint({ name, binaryPath }: Instance): void {
  const binDir = dirname(binaryPath);
  if ((process.env.PATH ?? "").split(delimiter).includes(binDir)) {
    print(chalk.cyan(`Run: claude-${name} --help`));
    return;
  }
  print(chalk.yellow(`⚠ Warning: ${binDir} is not in your PATH`));
  print(chalk.gray(`Add to PATH by running:`));
  print(chalk.cyan(`  echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc`));
  print(chalk.cyan(`  source ~/.zshrc`));
  print();
  print(chalk.gray(`Or run directly: ${binaryPath} --help`));
}

export function printCreated(instance: Instance): void {
  print(chalk.green(`\n✓ Instance '${instance.name}' created successfully!`));
  print(chalk.gray(`  Binary: ${instance.binaryPath}`));
  print(chalk.gray(`  Config: ${instance.configDir}`));
  print();
  printRunHint(instance);
}
