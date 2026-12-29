import chalk from "chalk";
import type { Command } from "commander";
import prompts from "prompts";
import { requireInstance, runGuarded } from "@/commands/shared";
import { removeInstance, type Instance } from "@/config";
import { print } from "@/output";
import { removeWrapper } from "@/wrapper";

async function confirmRemoval({ name, binaryPath, configDir }: Instance): Promise<boolean> {
  print(chalk.yellow(`About to remove instance '${name}':`));
  print(chalk.gray(`  Binary: ${binaryPath}`));
  print(chalk.gray(`  Config: ${configDir}`));
  print();
  print(chalk.yellow("Note: Config directory will NOT be deleted automatically."));
  print();

  const { confirmed } = await prompts({
    type: "confirm",
    name: "confirmed",
    message: `Remove instance '${name}'?`,
    initial: false,
  });
  return Boolean(confirmed);
}

async function removeCommand(name: string, force: boolean | undefined): Promise<void> {
  const instance = await requireInstance(name);

  if (!force && !(await confirmRemoval(instance))) {
    print(chalk.gray("Removal cancelled."));
    return;
  }

  await removeInstance(name);
  removeWrapper(instance.binaryPath);

  print(chalk.green(`✓ Instance '${name}' removed successfully!`));
  print();
  print(chalk.gray(`To remove config files, run: rm -rf ${instance.configDir}`));
}

export function registerRemove(program: Command): void {
  program
    .command("remove <name>")
    .alias("rm")
    .description("Remove a Claude Code instance")
    .option("-f, --force", "Skip confirmation prompt")
    .action((name: string, options: { force?: boolean }) => runGuarded(() => removeCommand(name, options.force)));
}
