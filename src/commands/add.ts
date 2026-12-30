import type { Command } from "commander";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { chooseCopySelection, type CopyFlags } from "@/commands/add-copy";
import { createInstance, printCreated } from "@/commands/add-create";
import {
  availableProviderNames,
  resolveProvider,
  type ProviderOptions,
  type ProviderSelection,
} from "@/commands/add-provider";
import { resolveSyncMode, type SyncModeOptions } from "@/commands/add-sync-mode";
import { failWith, runGuarded } from "@/commands/shared";
import { overlapsDefaultClaudeDir, type Instance } from "@/config";
import { SyncMode } from "@/constants";
import { getClaudeMultiVersion } from "@/version";
import { getDefaultBinaryPath } from "@/wrapper";

interface AddOptions extends SyncModeOptions, CopyFlags, ProviderOptions {
  config?: string;
  binary?: string;
}

interface InstanceDraft {
  name: string;
  configDir: string;
  binaryPath: string;
  syncMode: SyncMode;
  provider: ProviderSelection | undefined;
}

function resolveConfigDir(name: string, override: string | undefined): string {
  if (!override) return join(homedir(), `.claude-${name}`);
  if (overlapsDefaultClaudeDir(override)) {
    failWith(`✗ '${override}' overlaps the default Claude config directory. Choose a separate directory.`);
  }
  return resolve(override);
}

function resolveBinaryPath(name: string, override: string | undefined): string {
  return override ? resolve(override) : getDefaultBinaryPath(name);
}

function buildInstance({ name, configDir, binaryPath, syncMode, provider }: InstanceDraft): Instance {
  return {
    name,
    configDir,
    binaryPath,
    createdAt: new Date().toISOString(),
    autoSync: syncMode === SyncMode.Auto,
    syncMode,
    createdWithVersion: getClaudeMultiVersion(),
    ...(provider ? { providerTemplate: provider.template.name } : {}),
    ...(provider?.region ? { providerRegion: provider.region } : {}),
  };
}

async function addInstanceCommand(name: string, options: AddOptions): Promise<void> {
  const configDir = resolveConfigDir(name, options.config);
  const binaryPath = resolveBinaryPath(name, options.binary);
  const syncMode = resolveSyncMode(options);
  const provider = resolveProvider(options);

  const copy = await chooseCopySelection(name, options);
  if (!copy) return;

  const instance = buildInstance({ name, configDir, binaryPath, syncMode, provider });
  await createInstance(instance, { copy, syncMode, provider });
  printCreated(instance);
}

export function registerAdd(program: Command): void {
  program
    .command("add <name>")
    .description("Add a new Claude Code instance")
    .option("-c, --config <dir>", "Config directory path")
    .option("-b, --binary <path>", "Binary path (default: ~/.local/bin/claude-<name>)")
    .option("--copy-settings", "Copy co-author, thinking and enabled plugin settings from default Claude")
    .option("--copy-all", "Copy CLAUDE.md, plugins, skills and other files from default Claude, without history or env")
    .option("--copy-mcp", "Copy MCP server configurations from default Claude")
    .option("--skip-prompts", "Skip interactive prompts (start fresh)")
    .option("--provider <name>", `Use a provider template (${availableProviderNames()})`)
    .option("--api-key <key>", "API key for the provider")
    .option(
      "--region <region>",
      "Region for regional providers (e.g., cn, sgp, ams for mimo-token, mimo-token-ultraspeed)",
    )
    .option("--auto-sync", "Auto-sync plugins/skills via symlinks (default)")
    .option("--manual", "Manually manage plugins/skills (full copy)")
    .option("--half-manual", "Symlink individual plugins/skills, new installs stay isolated")
    .option("--sync-mode <mode>", "Sync mode: auto, half-manual, full-manual")
    .action((name: string, options: AddOptions) => runGuarded(() => addInstanceCommand(name, options)));
}
