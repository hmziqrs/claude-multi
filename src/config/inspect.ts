import { existsSync, lstatSync, readdirSync, readlinkSync } from "node:fs";
import { join } from "node:path";
import { SYNC_DIRS } from "./claude-dir";
import { lstatSafe, resolveLinkTarget } from "./fs";

function isBrokenSymlink(path: string): boolean {
  try {
    if (!lstatSync(path).isSymbolicLink()) return false;
    const target = readlinkSync(path);
    if (!target) return true;
    return !existsSync(resolveLinkTarget(path, target));
  } catch {
    return false;
  }
}

function findBrokenItems(dirPath: string, dir: string): string[] {
  try {
    return readdirSync(dirPath)
      .filter((name) => isBrokenSymlink(join(dirPath, name)))
      .map((name) => `${dir}/${name}`);
  } catch {
    return [];
  }
}

export function detectBrokenSymlinks(configDir: string): { broken: string[]; all: string[] } {
  const result: { broken: string[]; all: string[] } = { broken: [], all: [] };

  for (const dir of SYNC_DIRS) {
    const targetPath = join(configDir, dir);
    const stats = lstatSafe(targetPath);
    if (!stats) continue;
    result.all.push(dir);

    if (stats.isSymbolicLink()) {
      if (isBrokenSymlink(targetPath)) result.broken.push(dir);
    } else if (stats.isDirectory()) {
      result.broken.push(...findBrokenItems(targetPath, dir));
    }
  }

  return result;
}

export function isPluginsSymlinked(configDir: string): boolean {
  return lstatSafe(join(configDir, "plugins"))?.isSymbolicLink() ?? false;
}

function hasLinkedItem(dirPath: string): boolean {
  try {
    return readdirSync(dirPath).some((name) => lstatSafe(join(dirPath, name))?.isSymbolicLink() === true);
  } catch {
    return false;
  }
}

export function isHalfManualSync(configDir: string): boolean {
  return SYNC_DIRS.some((dir) => {
    const dirPath = join(configDir, dir);
    return lstatSafe(dirPath)?.isDirectory() === true && hasLinkedItem(dirPath);
  });
}
