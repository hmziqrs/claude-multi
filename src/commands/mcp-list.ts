import chalk from "chalk";
import { printUnloadedNotice } from "@/commands/mcp-select";
import { listInstances, listMcpServers, type Instance, type McpServer } from "@/config";
import { print } from "@/output";

async function listByInstance(instances: Instance[]): Promise<void> {
  print(chalk.bold("\n📋 MCP Servers by Instance\n"));

  const results = await Promise.all(
    instances.map(async (instance) => ({ instance, lookup: await listMcpServers(instance.name) })),
  );
  for (const { instance, lookup } of results) {
    const entries = Object.entries(lookup?.servers ?? {});
    print(chalk.cyan(`● ${instance.name}`));
    print(chalk.gray(`  MCP Servers: ${entries.length > 0 ? entries.length : "None"}`));
    for (const [serverName, server] of entries) print(chalk.gray(`    • ${serverName} (${server.type ?? "stdio"})`));
    if (lookup) printUnloadedNotice(lookup);
    print();
  }
}

function printServer(serverName: string, server: McpServer): void {
  print(chalk.cyan(`● ${serverName}`));
  print(chalk.gray(`  Type: ${server.type ?? "stdio"}`));

  if (server.command) {
    print(chalk.gray(`  Command: ${server.command}`));
    if (server.args && server.args.length > 0) print(chalk.gray(`  Args: ${server.args.join(" ")}`));
  }
  if (server.url) print(chalk.gray(`  URL: ${server.url}`));

  const envCount = Object.keys(server.env ?? {}).length;
  if (envCount > 0) print(chalk.gray(`  Environment variables: ${envCount}`));
  print();
}

async function listForInstance(instanceName: string): Promise<void> {
  const lookup = await listMcpServers(instanceName);
  if (!lookup || Object.keys(lookup.servers).length === 0) {
    print(chalk.yellow(`No MCP servers found in instance '${instanceName}'`));
    return;
  }

  print(chalk.bold(`\n📋 MCP Servers in '${instanceName}'\n`));
  for (const [serverName, server] of Object.entries(lookup.servers)) printServer(serverName, server);
  printUnloadedNotice(lookup);
}

export async function listServers(instanceName: string): Promise<void> {
  const instances = await listInstances();

  if (instances.length === 0) {
    print(chalk.yellow("No instances found."));
    print(chalk.gray("Create an instance with: claude-multi add <name>"));
    return;
  }

  if (instanceName) {
    await listForInstance(instanceName);
  } else {
    await listByInstance(instances);
  }
}
