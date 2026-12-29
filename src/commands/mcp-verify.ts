import chalk from "chalk";
import { nameOrPrompt } from "@/commands/mcp-select";
import { listInstances, listMcpServers, type McpServer } from "@/config";
import { McpServerType } from "@/constants";
import { print } from "@/output";

function findProblem({ type, command, url }: McpServer): string | null {
  if (type === McpServerType.Stdio && !command) return "Missing command for stdio server";
  if ((type === McpServerType.Http || type === McpServerType.Sse) && !url) return `Missing URL for ${type} server`;
  return null;
}

function printVerdict(serverName: string, server: McpServer): void {
  print(chalk.gray(`  • ${serverName}: ${server.type}`));
  const problem = findProblem(server);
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

  const servers = await listMcpServers(name);
  if (!servers) {
    print(chalk.yellow("⚠ No MCP configuration found"));
    return;
  }

  print(chalk.green(`✓ Found ${Object.keys(servers).length} MCP server(s)`));
  for (const [serverName, server] of Object.entries(servers)) printVerdict(serverName, server);
}
