import chalk from "chalk";
import prompts from "prompts";
import type { Instance, McpLookup } from "@/config";
import { print } from "@/output";

export function printUnloadedNotice({ unloadedFile, stateFile }: McpLookup): void {
  if (!unloadedFile) return;
  print(chalk.yellow(`  ⚠ Claude Code does not load MCP servers from ${unloadedFile}`));
  print(chalk.yellow(`    Move the mcpServers block to ${stateFile}`));
}

export async function nameOrPrompt(name: string, message: string, instances: Instance[]): Promise<string | undefined> {
  if (name) return name;
  const response = await prompts({
    type: "select",
    name: "selected",
    message,
    choices: instances.map((instance) => ({ title: instance.name, value: instance.name })),
  });
  return response.selected as string | undefined;
}
