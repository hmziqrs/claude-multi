import chalk from "chalk";
import type { Command } from "commander";
import { runGuarded } from "@/commands/shared";
import { print } from "@/output";
import { getClaudeCodeVersion, updateClaudeCode } from "@/version";

function showInstalledVersion(): void {
  const current = getClaudeCodeVersion();

  if (!current) {
    print(chalk.yellow("Claude Code is not installed or not on PATH"));
    print(chalk.gray("Install it from https://code.claude.com/docs/en/setup"));
    return;
  }

  print(`${chalk.gray("Installed:")} ${chalk.cyan(current)}`);
  print(chalk.gray("Run 'claude-multi update' to check for and install updates (runs claude update)"));
}

export function registerVersion(program: Command): void {
  program
    .command("version")
    .description("Show the installed Claude Code version")
    .action(() => runGuarded(showInstalledVersion));

  program
    .command("update")
    .description("Update Claude Code using its built-in updater (claude update)")
    .action(() => runGuarded(updateClaudeCode));
}
