import { existsSync, lstatSync, mkdirSync, readdirSync, statSync, type Stats } from "node:fs";
import { copyFile, mkdir, symlink } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";

export function ensureDir(path: string): void {
  if (!existsSync(path)) {
    mkdirSync(path, { recursive: true });
  }
}

export function lstatSafe(path: string): Stats | null {
  try {
    return lstatSync(path);
  } catch {
    return null;
  }
}

export function statSafe(path: string): Stats | null {
  try {
    return statSync(path);
  } catch {
    return null;
  }
}

export function isDirectory(path: string): boolean {
  return statSafe(path)?.isDirectory() ?? false;
}

export async function copyDirRecursive(source: string, target: string): Promise<void> {
  if (!existsSync(target)) {
    await mkdir(target, { recursive: true });
  }
  const copies = await Promise.allSettled(
    readdirSync(source).map(async (entry) => {
      const sourcePath = join(source, entry);
      const targetPath = join(target, entry);
      if (statSync(sourcePath).isDirectory()) {
        await copyDirRecursive(sourcePath, targetPath);
      } else {
        await copyFile(sourcePath, targetPath);
      }
    }),
  );
  const failed = copies.find((copy) => copy.status === "rejected");
  if (failed) throw failed.reason;
}

export function resolveLinkTarget(linkPath: string, target: string): string {
  return isAbsolute(target) ? target : resolve(dirname(linkPath), target);
}

export function dirSymlinkType(): "junction" | "dir" {
  // why: Windows needs admin rights or Developer Mode for directory symlinks, but not for junctions.
  return process.platform === "win32" ? "junction" : "dir";
}

export async function linkItem(source: string, target: string, directory: boolean): Promise<void> {
  const junction = directory && process.platform === "win32";
  const linkTarget = junction ? source : relative(dirname(target), source);
  await symlink(linkTarget, target, directory ? dirSymlinkType() : "file");
}
