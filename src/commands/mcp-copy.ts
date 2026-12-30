import chalk from "chalk";
import { nameOrPrompt } from "@/commands/mcp-select";
import { copyMcpServersBetweenInstances, listInstances } from "@/config";
import { print } from "@/output";

export async function copyMcpServers(sourceName: string, targetName: string): Promise<void> {
  const instances = await listInstances();

  if (instances.length < 2) {
    print(chalk.yellow("Need at least 2 instances to copy MCP servers between them."));
    return;
  }

  const source = await nameOrPrompt(sourceName, "Select source instance:", instances);
  if (!source) return;

  const others = instances.filter((instance) => instance.name !== source);
  const target = await nameOrPrompt(targetName, "Select target instance:", others);
  if (!target) return;

  if (source === target) {
    print(chalk.yellow("Source and target instances must be different."));
    return;
  }

  print(chalk.bold(`\n🔄 Copying MCP servers from '${source}' to '${target}'\n`));
  const kept = await copyMcpServersBetweenInstances(source, target);
  print(chalk.green(`✓ MCP servers copied successfully!`));
  if (kept.length > 0) {
    print(chalk.yellow(`⚠ Not copied, '${target}' keeps its own version of: ${kept.join(", ")}`));
  }
}
