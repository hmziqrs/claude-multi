import { Command } from "commander";
import { registerAdd } from "@/commands/add";
import { registerAutoSync } from "@/commands/auto-sync";
import { registerDoctor } from "@/commands/doctor";
import { registerFixSymlinks } from "@/commands/fix-symlinks";
import { registerList } from "@/commands/list";
import { registerMcp } from "@/commands/mcp";
import { registerPlugins } from "@/commands/plugins";
import { registerRemove } from "@/commands/remove";
import { registerTui } from "@/commands/tui";
import { checkForUpdatesOnce } from "@/commands/update-check";
import { registerVersion } from "@/commands/version";
import { getClaudeMultiVersion } from "@/version";

const program = new Command();

program
  .name("claude-multi")
  .description("Manage multiple Claude Code instances with different aliases")
  .version(getClaudeMultiVersion());

registerAdd(program);
registerRemove(program);
registerList(program);
registerVersion(program);
registerAutoSync(program);
registerFixSymlinks(program);
registerDoctor(program);
registerPlugins(program);
registerMcp(program);
registerTui(program);

await program.parseAsync();
await checkForUpdatesOnce();
