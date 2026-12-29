import chalk from "chalk";
import prompts from "prompts";
import { exitWithCode } from "@/commands/shared";
import { hasDefaultClaudeConfig, hasDefaultMcpConfig } from "@/config";
import { CopyOption } from "@/constants";
import { toMessage } from "@/errors";
import { print, printError } from "@/output";

export interface CopySelection {
  settings: boolean;
  mcpServers: boolean;
  allFiles: boolean;
}

export interface CopyFlags {
  copySettings?: boolean;
  copyAll?: boolean;
  copyMcp?: boolean;
  skipPrompts?: boolean;
  provider?: string;
}

interface CopyChoice {
  title: string;
  value: CopyOption;
}

const SETTINGS_CHOICES = new Set<CopyOption>([CopyOption.Settings, CopyOption.SettingsAndMcp, CopyOption.All]);
const MCP_CHOICES = new Set<CopyOption>([CopyOption.Mcp, CopyOption.SettingsAndMcp, CopyOption.All]);
const NOTHING: CopySelection = { settings: false, mcpServers: false, allFiles: false };

function selectionFromFlags(flags: CopyFlags): CopySelection {
  return {
    settings: Boolean(flags.copyAll) || Boolean(flags.copySettings),
    mcpServers: Boolean(flags.copyMcp),
    allFiles: Boolean(flags.copyAll),
  };
}

function selectionFromChoice(choice: CopyOption): CopySelection {
  return {
    settings: SETTINGS_CHOICES.has(choice),
    mcpServers: MCP_CHOICES.has(choice),
    allFiles: choice === CopyOption.All,
  };
}

function copyChoices(hasSettings: boolean, hasMcp: boolean): CopyChoice[] {
  const choices: CopyChoice[] = [{ title: "Nothing - start fresh", value: CopyOption.None }];
  if (hasSettings) choices.push({ title: "Only settings.json", value: CopyOption.Settings });
  if (hasMcp) choices.push({ title: "Only MCP servers", value: CopyOption.Mcp });
  if (hasSettings && hasMcp) choices.push({ title: "Settings + MCP servers", value: CopyOption.SettingsAndMcp });
  if (hasSettings) choices.push({ title: "All files (settings, CLAUDE.md, plugins, etc.)", value: CopyOption.All });
  return choices;
}

async function promptCopySelection(): Promise<CopySelection> {
  const hasSettings = hasDefaultClaudeConfig();
  const hasMcp = await hasDefaultMcpConfig();
  if (!hasSettings && !hasMcp) return NOTHING;

  print(chalk.gray("\nFound existing Claude Code configuration at ~/.claude"));
  const response = await prompts([
    {
      type: "select",
      name: "copyOption",
      message: "What would you like to copy from default Claude?",
      choices: copyChoices(hasSettings, hasMcp),
      initial: 1,
    },
  ]);
  const choice = response.copyOption as CopyOption | undefined;
  if (choice === undefined) {
    print(chalk.yellow("\n✗ Cancelled"));
    exitWithCode(0);
  }
  return selectionFromChoice(choice);
}

async function runAddWizard(name: string): Promise<boolean> {
  if (process.env.CLAUDE_MULTI_INK === "false") return false;
  try {
    const [{ render }, React, { AddInstance }] = await Promise.all([
      import("ink"),
      import("react"),
      import("@/ink/screens/AddInstance"),
    ]);
    const { waitUntilExit } = render(
      React.createElement(AddInstance, { onBack: () => exitWithCode(0), initialName: name }),
    );
    await waitUntilExit();
    return true;
  } catch (inkError: unknown) {
    printError(chalk.yellow(`Ink UI unavailable, falling back to prompts: ${toMessage(inkError)}`));
    return false;
  }
}

export async function chooseCopySelection(name: string, flags: CopyFlags): Promise<CopySelection | null> {
  const decidedByFlags = [flags.copySettings, flags.copyAll, flags.copyMcp, flags.skipPrompts, flags.provider];
  if (decidedByFlags.some(Boolean)) return selectionFromFlags(flags);
  if (await runAddWizard(name)) return null;
  return promptCopySelection();
}
