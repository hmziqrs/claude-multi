import { existsSync, lstatSync, readdirSync, readlinkSync, rmSync } from "node:fs";
import { copyFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import chalk from "chalk";
import { ClaudeMultiError, ErrorCode } from "@/errors";
import { print } from "@/output";
import { getDefaultClaudeDir, SYNC_DIRS } from "./claude-dir";
import { copyDirRecursive, ensureDir, isDirectory, linkItem, lstatSafe, resolveLinkTarget } from "./fs";

interface SyncPaths {
  dir: string;
  sourcePath: string;
  targetPath: string;
}

async function forEachSyncDir(configDir: string, apply: (paths: SyncPaths) => Promise<void>): Promise<void> {
  const defaultDir = getDefaultClaudeDir();
  if (!existsSync(configDir)) {
    throw new ClaudeMultiError(ErrorCode.INSTANCE_DIR_NOT_FOUND, "Instance config directory does not exist");
  }

  await Promise.all(
    SYNC_DIRS.map(async (dir) => {
      const sourcePath = join(defaultDir, dir);
      if (!existsSync(sourcePath)) {
        print(chalk.yellow(`  ⚠ Source ${dir} not found in ${defaultDir}, skipping`));
        return;
      }
      await apply({ dir, sourcePath, targetPath: join(configDir, dir) });
    }),
  );
}

function keepSyncedLink({ dir, sourcePath, targetPath }: SyncPaths): boolean {
  try {
    const resolvedTarget = resolveLinkTarget(targetPath, readlinkSync(targetPath));
    if (resolvedTarget === resolve(sourcePath) && existsSync(targetPath)) {
      print(chalk.gray(`  ✓ ${dir} already synced`));
      return true;
    }
    rmSync(targetPath, { force: true });
  } catch {
    rmSync(targetPath, { force: true, recursive: true });
  }
  return false;
}

async function syncDir(paths: SyncPaths): Promise<void> {
  if (lstatSafe(paths.targetPath) && keepSyncedLink(paths)) return;
  await linkItem(paths.sourcePath, paths.targetPath, true);
  print(chalk.green(`  ✓ Symlinked: ${paths.dir} -> ${paths.sourcePath}`));
}

export async function syncPluginsAndSkills(configDir: string): Promise<void> {
  await forEachSyncDir(configDir, syncDir);
}

function removeDirLink(targetPath: string, dir: string): void {
  try {
    if (lstatSync(targetPath).isSymbolicLink()) {
      rmSync(targetPath, { force: true });
      print(chalk.gray(`  ✓ Removed directory symlink for ${dir}`));
    }
  } catch {}
}

function isLinkTo(linkPath: string, expected: string): boolean {
  try {
    return resolveLinkTarget(linkPath, readlinkSync(linkPath)) === expected;
  } catch {
    return false;
  }
}

function claimItemSlot(sourceEntry: string, targetEntry: string): "own-copy" | "linked" | "free" {
  const existing = lstatSafe(targetEntry);
  if (!existing) return "free";
  if (!existing.isSymbolicLink()) return "own-copy";
  if (isLinkTo(targetEntry, sourceEntry)) return "linked";
  rmSync(targetEntry, { force: true });
  return "free";
}

async function halfSyncDir({ dir, sourcePath, targetPath }: SyncPaths): Promise<void> {
  removeDirLink(targetPath, dir);
  ensureDir(targetPath);

  let linked = 0;
  for (const name of readdirSync(sourcePath)) {
    const sourceEntry = join(sourcePath, name);
    const targetEntry = join(targetPath, name);
    const slot = claimItemSlot(sourceEntry, targetEntry);
    if (slot === "own-copy") continue;
    if (slot === "free") await linkItem(sourceEntry, targetEntry, isDirectory(sourceEntry));
    linked++;
  }

  print(chalk.green(`  ✓ Half-synced ${dir}: ${linked} item(s) individually symlinked`));
}

export async function halfSyncPluginsAndSkills(configDir: string): Promise<void> {
  await forEachSyncDir(configDir, halfSyncDir);
}

async function copyItem(source: string, target: string): Promise<void> {
  if (isDirectory(source)) {
    await copyDirRecursive(source, target);
  } else {
    await copyFile(source, target);
  }
}

function isLink(path: string): boolean {
  try {
    readlinkSync(path);
    return true;
  } catch {
    return false;
  }
}

function takeLinkSource(linkPath: string): string | null {
  const source = resolveLinkTarget(linkPath, readlinkSync(linkPath));
  rmSync(linkPath, { force: true });
  return existsSync(source) ? source : null;
}

async function materializeItems({ dir, sourcePath, targetPath }: SyncPaths): Promise<void> {
  let replaced = 0;
  for (const name of readdirSync(targetPath)) {
    const entryPath = join(targetPath, name);
    if (!lstatSafe(entryPath)?.isSymbolicLink()) continue;
    const linkSource = takeLinkSource(entryPath);
    if (linkSource === null) continue;
    await copyItem(linkSource, entryPath);
    replaced++;
  }

  for (const name of readdirSync(sourcePath)) {
    const targetEntry = join(targetPath, name);
    if (existsSync(targetEntry)) continue;
    await copyItem(join(sourcePath, name), targetEntry);
    replaced++;
  }

  if (replaced > 0) {
    print(chalk.green(`  ✓ ${dir}: replaced ${replaced} symlink(s) with copies`));
  } else {
    print(chalk.gray(`  ✓ ${dir}: already fully independent`));
  }
}

async function unsyncDir(paths: SyncPaths): Promise<void> {
  const { dir, sourcePath, targetPath } = paths;
  if (isLink(targetPath)) {
    rmSync(targetPath, { force: true });
    print(chalk.gray(`  ✓ Removed directory symlink for ${dir}`));
  }

  if (existsSync(targetPath)) {
    await materializeItems(paths);
    return;
  }

  await copyDirRecursive(sourcePath, targetPath);
  print(chalk.green(`  ✓ Copied files for ${dir}`));
}

export async function unsyncPluginsAndSkills(configDir: string): Promise<void> {
  await forEachSyncDir(configDir, unsyncDir);
}
