import { existsSync, readdirSync, readlinkSync, rmSync } from "node:fs";
import { symlink } from "node:fs/promises";
import { basename, join } from "node:path";
import chalk from "chalk";
import { SyncMode } from "@/constants";
import { ClaudeMultiError, ErrorCode } from "@/errors";
import { print } from "@/output";
import { getDefaultClaudeDir, SYNC_DIRS } from "./claude-dir";
import {
  copyFileKeepingBackup,
  dirSymlinkType,
  ensureDir,
  isDirectory,
  isLink,
  linkItem,
  lstatSafe,
  moveAside,
  statSafe,
} from "./fs";
import { copySettingsFromDefault } from "./settings";

const PER_INSTANCE_ENTRIES = new Set([
  "settings.json",
  "settings.local.json",
  "config.json",
  ".config.json",
  ".claude.json",
  "history.jsonl",
  "projects",
  "sessions",
  "paste-cache",
  "debug",
  "session-env",
  "todos",
  "file-history",
  "shell-snapshots",
  "statsig",
  "mcp-cache",
  "mcp-logs",
  ".mcp-temp",
]);

const SYNCED_ENTRIES = new Set<string>(SYNC_DIRS);

function clearLinkSlot(sourcePath: string, targetPath: string, entry: string): boolean {
  if (!lstatSafe(targetPath)) return true;
  if (!isLink(targetPath)) {
    const backup = moveAside(targetPath);
    if (backup) print(chalk.yellow(`  ⚠ Moved existing ${entry} to ${backup}`));
    return true;
  }
  if (readlinkSync(targetPath) === sourcePath) {
    print(`  ✓ Already symlinked: ${entry}`);
    return false;
  }
  print(chalk.yellow(`  ⚠ Replacing incorrect symlink: ${entry}`));
  rmSync(targetPath, { force: true });
  return true;
}

async function linkWholeDir(sourcePath: string, targetPath: string, entry: string): Promise<void> {
  if (!clearLinkSlot(sourcePath, targetPath, entry)) return;
  await symlink(sourcePath, targetPath, dirSymlinkType());
  print(`  Symlinked: ${entry} -> ${sourcePath}`);
}

async function linkDirItems(sourcePath: string, targetPath: string, entry: string): Promise<void> {
  ensureDir(targetPath);
  let linked = 0;
  for (const name of readdirSync(sourcePath)) {
    const itemSource = join(sourcePath, name);
    const itemTarget = join(targetPath, name);
    if (lstatSafe(itemTarget)) continue;
    await linkItem(itemSource, itemTarget, isDirectory(itemSource));
    linked++;
  }
  print(`  Half-synced: ${entry} (${linked} items individually symlinked)`);
}

async function copyEntry(sourcePath: string, targetPath: string, directory: boolean): Promise<void> {
  if (!directory) {
    const backup = await copyFileKeepingBackup(sourcePath, targetPath);
    if (backup) print(chalk.yellow(`  ⚠ Moved existing ${basename(targetPath)} to ${backup}`));
    return;
  }

  ensureDir(targetPath);
  for (const name of readdirSync(sourcePath)) {
    const childSource = join(sourcePath, name);
    const stat = statSafe(childSource);
    if (stat) await copyEntry(childSource, join(targetPath, name), stat.isDirectory());
  }
}

async function copySyncedDir(sourcePath: string, targetPath: string, entry: string, mode: SyncMode): Promise<void> {
  if (mode === SyncMode.Auto) {
    await linkWholeDir(sourcePath, targetPath, entry);
  } else if (mode === SyncMode.HalfManual) {
    await linkDirItems(sourcePath, targetPath, entry);
  } else {
    await copyEntry(sourcePath, targetPath, true);
  }
}

async function copyTopLevelEntries(source: string, target: string, mode: SyncMode): Promise<void> {
  for (const entry of readdirSync(source)) {
    if (PER_INSTANCE_ENTRIES.has(entry)) continue;
    const sourcePath = join(source, entry);
    const targetPath = join(target, entry);
    const stat = statSafe(sourcePath);
    if (!stat) continue;

    if (stat.isDirectory() && SYNCED_ENTRIES.has(entry)) {
      await copySyncedDir(sourcePath, targetPath, entry, mode);
    } else {
      await copyEntry(sourcePath, targetPath, stat.isDirectory());
    }
  }
}

function toSyncMode(syncModeOrAutoSync: SyncMode | boolean): SyncMode {
  if (typeof syncModeOrAutoSync !== "boolean") return syncModeOrAutoSync;
  return syncModeOrAutoSync ? SyncMode.Auto : SyncMode.FullManual;
}

export async function copyAllFromDefault(
  targetConfigDir: string,
  syncModeOrAutoSync: SyncMode | boolean = false,
): Promise<void> {
  const defaultDir = getDefaultClaudeDir();
  if (!existsSync(defaultDir)) {
    throw new ClaudeMultiError(ErrorCode.DEFAULT_DIR_NOT_FOUND, "Default Claude directory not found");
  }

  ensureDir(targetConfigDir);
  await copyTopLevelEntries(defaultDir, targetConfigDir, toSyncMode(syncModeOrAutoSync));
  if (existsSync(join(defaultDir, "settings.json"))) {
    await copySettingsFromDefault(targetConfigDir);
  }
}
