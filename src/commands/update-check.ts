import chalk from "chalk";
import prompts from "prompts";
import { exitWithCode } from "@/commands/shared";
import { toMessage } from "@/errors";
import { print, printError } from "@/output";
import { checkForClaudeMultiUpdates, upgradeClaudeMulti } from "@/version";

let hasChecked = false;

async function offerUpdate(): Promise<void> {
  const updateInfo = await checkForClaudeMultiUpdates();
  if (!updateInfo.updateAvailable) return;

  print();
  print(chalk.yellow(`New version available: claude-multi ${updateInfo.latest}`));
  print(chalk.gray(`Current version: ${updateInfo.current}`));
  print();

  const { shouldUpdate } = await prompts({
    type: "confirm",
    name: "shouldUpdate",
    message: "Would you like to update now?",
    initial: true,
  });
  if (!shouldUpdate) return;

  print(chalk.cyan("\nUpdating claude-multi...\n"));
  upgradeClaudeMulti();
  print(chalk.green("\nUpdate complete! Please run your command again.\n"));
  exitWithCode(0);
}

export async function checkForUpdatesOnce(): Promise<void> {
  if (hasChecked || process.env.CLAUDE_MULTI_UPDATE_CHECK !== "true") return;
  hasChecked = true;
  try {
    await offerUpdate();
  } catch (error: unknown) {
    printError(chalk.yellow(`⚠ ${toMessage(error)}`));
  }
}
