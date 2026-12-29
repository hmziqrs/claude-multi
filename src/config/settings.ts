import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import chalk from "chalk";
import { ClaudeMultiError, ErrorCode, toMessage } from "@/errors";
import { print, printError } from "@/output";
import { writeJsonFileAtomic } from "@/util/json-file";
import { getDefaultClaudeDir } from "./claude-dir";
import { ensureDir, moveAside } from "./fs";
import type { ClaudeSettings } from "./types";

const SECRET_FREE_SETTINGS_KEYS = ["includeCoAuthoredBy", "alwaysThinkingEnabled", "enabledPlugins"];

export async function readClaudeSettings(configDir: string): Promise<ClaudeSettings | null> {
  const settingsFile = join(configDir, "settings.json");
  if (!existsSync(settingsFile)) return null;

  try {
    const content = await readFile(settingsFile, "utf-8");
    return JSON.parse(content) as ClaudeSettings;
  } catch (error: unknown) {
    printError(chalk.yellow(`Warning: Failed to parse settings.json: ${String(error)}`));
    return null;
  }
}

export async function readSettingsForUpdate(configDir: string): Promise<ClaudeSettings> {
  const settingsFile = join(configDir, "settings.json");
  if (!existsSync(settingsFile)) return {};
  try {
    return JSON.parse(await readFile(settingsFile, "utf-8")) as ClaudeSettings;
  } catch (err: unknown) {
    throw new ClaudeMultiError(ErrorCode.CONFIG_CORRUPTED, `${settingsFile} is corrupted: ${toMessage(err)}`, {
      cause: err,
    });
  }
}

export async function writeClaudeSettings(configDir: string, settings: ClaudeSettings): Promise<void> {
  ensureDir(configDir);
  await writeJsonFileAtomic(join(configDir, "settings.json"), settings);
}

export async function getEnabledPlugins(configDir: string): Promise<Record<string, boolean> | null> {
  const settings = await readClaudeSettings(configDir);
  return settings?.enabledPlugins ?? null;
}

export async function setEnabledPlugins(configDir: string, enabledPlugins: Record<string, boolean>): Promise<void> {
  const settings = await readSettingsForUpdate(configDir);
  settings.enabledPlugins = enabledPlugins;
  await writeClaudeSettings(configDir, settings);
}

async function setPluginEnabled(configDir: string, pluginId: string, enabled: boolean): Promise<void> {
  const settings = await readSettingsForUpdate(configDir);
  settings.enabledPlugins ??= {};
  settings.enabledPlugins[pluginId] = enabled;
  await writeClaudeSettings(configDir, settings);
}

export async function enablePlugin(configDir: string, pluginId: string): Promise<void> {
  await setPluginEnabled(configDir, pluginId, true);
}

export async function disablePlugin(configDir: string, pluginId: string): Promise<void> {
  await setPluginEnabled(configDir, pluginId, false);
}

export function listAvailablePlugins(): Promise<Record<string, boolean> | null> {
  return getEnabledPlugins(getDefaultClaudeDir());
}

export async function copySettingsFromDefault(targetConfigDir: string): Promise<void> {
  const sourceSettings = join(getDefaultClaudeDir(), "settings.json");
  if (!existsSync(sourceSettings)) {
    throw new ClaudeMultiError(ErrorCode.DEFAULT_SETTINGS_NOT_FOUND, "Default Claude settings.json not found");
  }

  const content = await readFile(sourceSettings, "utf-8");
  const settings = JSON.parse(content) as Record<string, unknown>;
  const safeSettings: Record<string, unknown> = {};
  for (const key of SECRET_FREE_SETTINGS_KEYS) {
    if (settings[key] !== undefined) safeSettings[key] = settings[key];
  }

  ensureDir(targetConfigDir);
  const targetSettings = join(targetConfigDir, "settings.json");
  if (existsSync(targetSettings) && !isDeepStrictEqual(await readClaudeSettings(targetConfigDir), safeSettings)) {
    print(chalk.yellow(`  ⚠ Moved existing settings.json to ${moveAside(targetSettings)}`));
  }
  await writeJsonFileAtomic(targetSettings, safeSettings);
}
