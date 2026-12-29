import { McpServerType } from "@/constants";
import type { McpServer } from "./types";

const KNOWN_TYPES = new Set<string>(Object.values(McpServerType));

export function findMcpProblem({ type, command, url }: Partial<McpServer>): string | null {
  const transport = type ?? McpServerType.Stdio;
  if (!KNOWN_TYPES.has(transport)) return `Unknown server type '${transport}'`;
  if (transport === McpServerType.Stdio) return command ? null : "Missing command for stdio server";
  return url ? null : `Missing URL for ${transport} server`;
}
