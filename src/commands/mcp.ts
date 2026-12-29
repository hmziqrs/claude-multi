import type { Command } from "commander";
import { copyMcpServers } from "@/commands/mcp-copy";
import { listServers } from "@/commands/mcp-list";
import { verifyServers } from "@/commands/mcp-verify";
import { failWithHint, runGuarded } from "@/commands/shared";
import { McpAction } from "@/constants";

type McpHandler = (instanceName: string, targetName: string) => Promise<void>;

const HANDLERS: Record<McpAction, McpHandler> = {
  [McpAction.List]: listServers,
  [McpAction.Copy]: copyMcpServers,
  [McpAction.Verify]: verifyServers,
};

function isMcpAction(action: string): action is McpAction {
  return Object.values<string>(McpAction).includes(action);
}

function mcpCommand(action: string, instanceName: string, targetName: string): Promise<void> {
  if (!isMcpAction(action)) failWithHint(`✗ Unknown action: ${action}`, "Available actions: list, copy, verify");
  return HANDLERS[action](instanceName, targetName);
}

export function registerMcp(program: Command): void {
  program
    .command("mcp")
    .description("Manage MCP server configurations")
    .argument("[action]", "Action to perform (list, copy, verify)", "list")
    .argument("[instance]", "Instance name (for list/verify) or source (for copy)", "")
    .argument("[target]", "Target instance name (for copy)", "")
    .action((action: string, instanceName: string, targetName: string) =>
      runGuarded(() => mcpCommand(action, instanceName, targetName)),
    );
}
