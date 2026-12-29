import chalk from "chalk";
import type { Command } from "commander";
import { coloredSyncMode, providerLabel, versionLabel } from "@/commands/labels";
import { requireInstance, runGuarded } from "@/commands/shared";
import { listInstances, type Instance } from "@/config";
import { print } from "@/output";

function createdLabel(instance: Instance): string {
  return new Date(instance.createdAt).toLocaleString();
}

function printListEntry(instance: Instance): void {
  print(chalk.cyan(`● ${instance.name}`));
  print(chalk.gray(`  Binary:  ${instance.binaryPath}`));
  print(chalk.gray(`  Config:  ${instance.configDir}`));
  print(chalk.gray(`  Created: ${createdLabel(instance)}`));
  if (instance.providerTemplate) {
    print(chalk.gray(`  Provider: ${providerLabel(instance.providerTemplate, instance.providerRegion)}`));
  }
  print(chalk.gray(`  Sync mode: ${coloredSyncMode(instance)}`));
  print(chalk.gray(`  Version:  ${versionLabel(instance.createdWithVersion)}`));
  print();
}

async function listCommand(): Promise<void> {
  const instances = await listInstances();

  if (instances.length === 0) {
    print(chalk.yellow("No instances found."));
    print();
    print(chalk.gray("Create one with: claude-multi add <name>"));
    return;
  }

  print(chalk.bold(`Found ${instances.length} instance(s):\n`));
  for (const instance of instances) printListEntry(instance);
}

async function infoCommand(name: string): Promise<void> {
  const instance = await requireInstance(name);

  print(chalk.bold(`Instance: ${chalk.cyan(instance.name)}\n`));
  print(`${chalk.gray("Binary:")}  ${instance.binaryPath}`);
  print(`${chalk.gray("Config:")}  ${instance.configDir}`);
  print(`${chalk.gray("Created:")} ${createdLabel(instance)}`);
  print(`${chalk.gray("Sync mode:")} ${coloredSyncMode(instance)}`);
  print(`${chalk.gray("Version:")}  ${versionLabel(instance.createdWithVersion)}`);
  if (instance.providerTemplate) {
    print(`${chalk.gray("Provider:")} ${providerLabel(instance.providerTemplate, instance.providerRegion)}`);
  }
}

export function registerList(program: Command): void {
  program
    .command("list")
    .alias("ls")
    .description("List all Claude Code instances")
    .action(() => runGuarded(listCommand));

  program
    .command("info <name>")
    .description("Show details about a specific instance")
    .action((name: string) => runGuarded(() => infoCommand(name)));
}
