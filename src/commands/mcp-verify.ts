import chalk from "chalk";
import { nameOrPrompt, printUnloadedNotice } from "@/commands/mcp-select";
import { findMcpProblem, listInstances, listMcpServers, type McpServer } from "@/config";
import { print } from "@/output";

function printVerdict(serverName: string, server: McpServer): void {
  print(chalk.gray(`  • ${serverName}: ${server.type ?? "no type"}`));
  const problem = findMcpProblem(server);
  if (problem) {
    print(chalk.yellow(`    ⚠ ${problem}`));
  } else {
    print(chalk.green(`    ✓ Configuration looks valid`));
  }
}

export async function verifyServers(instanceName: string): Promise<void> {
  const instances = await listInstances();

  if (instances.length === 0) {
    print(chalk.yellow("No instances found."));
    return;
  }

  const name = await nameOrPrompt(instanceName, "Select instance to verify:", instances);
  if (!name) return;

  print(chalk.bold(`\n🔍 Verifying MCP configuration in '${name}'\n`));

  const lookup = await listMcpServers(name);
  if (!lookup || Object.keys(lookup.servers).length === 0) {
    print(chalk.yellow("⚠ No MCP configuration found"));
    return;
  }

  print(chalk.green(`✓ Found ${Object.keys(lookup.servers).length} MCP server(s)`));
  for (const [serverName, server] of Object.entries(lookup.servers)) printVerdict(serverName, server);
  printUnloadedNotice(lookup);
}
