import chalk from "chalk";
import { getInstance, type Instance } from "@/config";
import { toMessage } from "@/errors";
import { print, printError } from "@/output";

export function exitWithCode(code: 0 | 1): never {
  process.exit(code);
}

export function failWith(message: string): never {
  printError(chalk.red(message));
  exitWithCode(1);
}

export function failWithHint(message: string, hint: string): never {
  printError(chalk.red(message));
  print(chalk.gray(hint));
  exitWithCode(1);
}

export async function runGuarded(action: () => void | Promise<void>): Promise<void> {
  try {
    await action();
  } catch (error: unknown) {
    failWith(`✗ Error: ${toMessage(error)}`);
  }
}

export async function requireInstance(name: string): Promise<Instance> {
  const instance = await getInstance(name);
  return instance ?? failWith(`✗ Instance '${name}' not found`);
}
