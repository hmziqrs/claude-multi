import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { copyFile } from "node:fs/promises";
import { join } from "node:path";
import chalk from "chalk";
import type { PluginCategory } from "@/constants";
import { ClaudeMultiError, ErrorCode, toMessage } from "@/errors";
import { printError } from "@/output";
import { getDefaultClaudeDir } from "./claude-dir";
import { copyDirRecursive, ensureDir, lstatSafe } from "./fs";
import { isPluginsSymlinked } from "./inspect";
import { isPluginRegistered, readInstalledPlugins, registerPlugin, unregisterPlugin } from "./plugin-registry";
import { MARKETPLACE_REL, pluginCategoryDir } from "./plugin-scan";

const PROCESS_LIST_MAX_BYTES = 64 * 1024 * 1024;
const MAX_SELECTION_BYTES = 100 * 1024 * 1024;
const SAFE_PLUGIN_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._@-]*$/;

interface PluginSelection {
  id: string;
  category: PluginCategory;
}

interface PriorInstall extends PluginSelection {
  hadFiles: boolean;
  wasRegistered: boolean;
}

function validatePluginId(pluginId: string): void {
  if (!pluginId || !SAFE_PLUGIN_ID_RE.test(pluginId) || pluginId.includes("..")) {
    throw new ClaudeMultiError(ErrorCode.INVALID_INPUT, `Invalid plugin ID '${pluginId}'.`);
  }
}

function pluginPathIn(baseDir: string, { id, category }: PluginSelection): string {
  return join(pluginCategoryDir(baseDir, category), id);
}

function isClaudeCodeRunning(configDir: string): boolean {
  if (process.env.NODE_ENV === "test" || process.platform === "win32") return false;
  try {
    const output = execFileSync("ps", ["eww", "-ax", "-o", "command="], {
      encoding: "utf-8",
      maxBuffer: PROCESS_LIST_MAX_BYTES,
      timeout: 2000,
    });
    return `${output.replaceAll("\n", " ")} `.includes(`CLAUDE_CONFIG_DIR=${configDir} `);
  } catch {
    return false;
  }
}

async function copyMarketplaceMetadata(defaultDir: string, targetConfigDir: string): Promise<void> {
  for (const metaFile of ["known_marketplaces.json", "blocklist.json"]) {
    const source = join(defaultDir, MARKETPLACE_REL, metaFile);
    const target = join(targetConfigDir, MARKETPLACE_REL, metaFile);
    if (existsSync(source) && !existsSync(target)) {
      await copyFile(source, target);
    }
  }
}

async function stagePluginFiles(source: string, target: string): Promise<string> {
  const staging = `${target}.installing`;
  rmSync(staging, { force: true, recursive: true });
  try {
    await copyDirRecursive(source, staging);
  } catch (err) {
    rmSync(staging, { force: true, recursive: true });
    throw err;
  }
  return staging;
}

async function replacePluginFiles(source: string, target: string, register: () => Promise<void>): Promise<void> {
  const staging = await stagePluginFiles(source, target);
  const previous = `${target}.previous`;
  const replacesInstall = lstatSafe(target) !== null;
  let setAside = false;
  try {
    rmSync(previous, { force: true, recursive: true });
    if (replacesInstall) {
      renameSync(target, previous);
      setAside = true;
    }
    renameSync(staging, target);
    await register();
  } catch (err) {
    rmSync(staging, { force: true, recursive: true });
    if (!replacesInstall || setAside) rmSync(target, { force: true, recursive: true });
    if (setAside) restoreStagedPlugin(previous, target);
    throw err;
  }
  rmSync(previous, { force: true, recursive: true });
}

export async function copySinglePlugin(
  targetConfigDir: string,
  pluginId: string,
  category: PluginCategory,
): Promise<void> {
  validatePluginId(pluginId);
  const defaultDir = getDefaultClaudeDir();
  const sourcePlugin = pluginPathIn(defaultDir, { id: pluginId, category });
  const targetPlugin = pluginPathIn(targetConfigDir, { id: pluginId, category });

  if (!existsSync(sourcePlugin)) {
    throw new ClaudeMultiError(ErrorCode.PLUGIN_NOT_FOUND, `Plugin '${pluginId}' not found in default Claude`);
  }

  readInstalledPlugins(targetConfigDir);
  ensureDir(pluginCategoryDir(targetConfigDir, category));
  await copyMarketplaceMetadata(defaultDir, targetConfigDir);
  await replacePluginFiles(sourcePlugin, targetPlugin, () => registerPlugin(targetConfigDir, pluginId));
}

function estimatePluginSize(pluginPath: string): number {
  let total = 0;
  try {
    for (const entry of readdirSync(pluginPath, { withFileTypes: true })) {
      const fullPath = join(pluginPath, entry.name);
      total += entry.isDirectory() ? estimatePluginSize(fullPath) : fileSize(fullPath);
    }
  } catch {}
  return total;
}

function fileSize(path: string): number {
  try {
    return statSync(path).size;
  } catch {
    return 0;
  }
}

function assertCanModifyPlugins(targetConfigDir: string): void {
  if (isPluginsSymlinked(targetConfigDir)) {
    throw new ClaudeMultiError(
      ErrorCode.SYMLINK_CONFLICT,
      "Cannot copy individual plugins to a symlinked instance. Disable auto-sync first.",
    );
  }
  if (isClaudeCodeRunning(targetConfigDir)) {
    throw new ClaudeMultiError(
      ErrorCode.INSTANCE_RUNNING,
      "Claude Code is running on this instance. Close it first before modifying plugins.",
    );
  }
}

function assertInstallable(selections: PluginSelection[]): void {
  const defaultDir = getDefaultClaudeDir();
  const missing = selections.find((selection) => !existsSync(pluginPathIn(defaultDir, selection)));
  if (missing) {
    throw new ClaudeMultiError(ErrorCode.PLUGIN_NOT_FOUND, `Plugin '${missing.id}' not found in default Claude`);
  }

  const totalSize = selections.reduce((sum, sel) => sum + estimatePluginSize(pluginPathIn(defaultDir, sel)), 0);
  if (totalSize > MAX_SELECTION_BYTES) {
    throw new ClaudeMultiError(
      ErrorCode.PLUGIN_TOO_LARGE,
      `Selected plugins total ${(totalSize / 1024 / 1024).toFixed(1)}MB. Ensure sufficient disk space.`,
    );
  }
}

function recordPriorInstalls(targetConfigDir: string, selections: PluginSelection[]): PriorInstall[] {
  const registry = readInstalledPlugins(targetConfigDir);
  return selections.map((selection) => ({
    ...selection,
    hadFiles: existsSync(pluginPathIn(targetConfigDir, selection)),
    wasRegistered: isPluginRegistered(registry, selection.id),
  }));
}

async function rollbackPlugins(targetConfigDir: string, attempted: PriorInstall[]): Promise<void> {
  for (const prior of attempted) {
    try {
      if (!prior.hadFiles) {
        rmSync(pluginPathIn(targetConfigDir, prior), { force: true, recursive: true });
      }
      if (!prior.wasRegistered) {
        await unregisterPlugin(targetConfigDir, prior.id);
      }
    } catch {
      printError(chalk.yellow("Warning: could not clean up backup"));
    }
  }
}

export async function copySelectedPlugins(targetConfigDir: string, selections: PluginSelection[]): Promise<void> {
  if (selections.length === 0) {
    throw new ClaudeMultiError(ErrorCode.NO_PLUGINS_SELECTED, "No plugins selected. Select at least one plugin.");
  }
  assertCanModifyPlugins(targetConfigDir);
  assertInstallable(selections);

  const priorInstalls = recordPriorInstalls(targetConfigDir, selections);
  let completed = 0;
  try {
    for (const selection of selections) {
      await copySinglePlugin(targetConfigDir, selection.id, selection.category);
      completed++;
    }
  } catch (err: unknown) {
    await rollbackPlugins(targetConfigDir, priorInstalls.slice(0, completed + 1));
    const rolledBack = priorInstalls.slice(0, completed).filter((prior) => !prior.hadFiles).length;
    throw new ClaudeMultiError(
      ErrorCode.PLUGIN_INSTALL_FAILED,
      `Plugin install failed, rolled back ${rolledBack} plugin(s). ${toMessage(err)}`,
      { cause: err },
    );
  }
}

function stageForRemoval(pluginPath: string, backupPath: string): void {
  try {
    renameSync(pluginPath, backupPath);
  } catch (err: unknown) {
    throw new ClaudeMultiError(
      ErrorCode.PLUGIN_REMOVE_FAILED,
      `Failed to stage plugin for removal: ${toMessage(err)}`,
      {
        cause: err,
      },
    );
  }
}

function restoreStagedPlugin(backupPath: string, pluginPath: string): void {
  try {
    renameSync(backupPath, pluginPath);
  } catch {
    printError(chalk.red("Rollback attempt failed: backup may need manual recovery"));
  }
}

export async function removeSinglePlugin(configDir: string, pluginId: string, category: PluginCategory): Promise<void> {
  validatePluginId(pluginId);
  if (isPluginsSymlinked(configDir)) {
    throw new ClaudeMultiError(
      ErrorCode.SYMLINK_CONFLICT,
      "Cannot remove plugins from a symlinked instance. Disable auto-sync first.",
    );
  }

  const pluginPath = pluginPathIn(configDir, { id: pluginId, category });
  if (!existsSync(pluginPath)) {
    throw new ClaudeMultiError(ErrorCode.PLUGIN_NOT_FOUND, `Plugin '${pluginId}' not found in this instance`);
  }

  readInstalledPlugins(configDir);
  const backupPath = pluginPath + ".removing";
  stageForRemoval(pluginPath, backupPath);
  try {
    await unregisterPlugin(configDir, pluginId);
    rmSync(backupPath, { force: true, recursive: true });
  } catch (err: unknown) {
    restoreStagedPlugin(backupPath, pluginPath);
    throw new ClaudeMultiError(ErrorCode.PLUGIN_REMOVE_FAILED, `Failed to remove plugin: ${toMessage(err)}`, {
      cause: err,
    });
  }
}
