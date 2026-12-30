import { readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

const OWNER_ONLY = 0o600;

function resolveDestination(filePath: string): { path: string; mode: number } {
  try {
    const path = realpathSync(filePath);
    return { path, mode: statSync(path).mode & 0o777 };
  } catch {
    return { path: filePath, mode: OWNER_ONLY };
  }
}

export function writeJsonFileAtomicSync(filePath: string, data: unknown): void {
  const { path, mode } = resolveDestination(filePath);
  const tmpPath = `${path}.tmp.${randomBytes(4).toString("hex")}`;
  try {
    writeFileSync(tmpPath, JSON.stringify(data, null, 2), { encoding: "utf-8", mode });
    JSON.parse(readFileSync(tmpPath, "utf-8"));
    renameSync(tmpPath, path);
  } catch (err: unknown) {
    rmSync(tmpPath, { force: true });
    throw err;
  }
}

export function writeJsonFileAtomic(filePath: string, data: unknown): Promise<void> {
  return new Promise((resolve) => {
    writeJsonFileAtomicSync(filePath, data);
    resolve();
  });
}
