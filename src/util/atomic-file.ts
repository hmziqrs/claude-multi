import { randomBytes } from "node:crypto";
import { readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";

interface AtomicWriteOptions {
  newFileMode: number;
  verify?: (written: string) => void;
}

function resolveDestination(filePath: string, newFileMode: number): { path: string; mode: number } {
  try {
    const path = realpathSync(filePath);
    return { path, mode: statSync(path).mode & 0o777 };
  } catch {
    return { path: filePath, mode: newFileMode };
  }
}

export function writeFileAtomicSync(
  filePath: string,
  content: string,
  { newFileMode, verify }: AtomicWriteOptions,
): void {
  const { path, mode } = resolveDestination(filePath, newFileMode);
  const tmpPath = `${path}.tmp.${randomBytes(4).toString("hex")}`;
  try {
    writeFileSync(tmpPath, content, { encoding: "utf-8", mode });
    verify?.(readFileSync(tmpPath, "utf-8"));
    renameSync(tmpPath, path);
  } catch (err: unknown) {
    rmSync(tmpPath, { force: true });
    throw err;
  }
}
