import { readFile, realpath, rename, stat, unlink, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";

const OWNER_ONLY = 0o600;

async function resolveDestination(filePath: string): Promise<{ path: string; mode: number }> {
  try {
    const path = await realpath(filePath);
    return { path, mode: (await stat(path)).mode & 0o777 };
  } catch {
    return { path: filePath, mode: OWNER_ONLY };
  }
}

export async function writeJsonFileAtomic<T>(filePath: string, data: T): Promise<void> {
  const { path, mode } = await resolveDestination(filePath);
  const tmpPath = path + ".tmp." + randomBytes(4).toString("hex");
  try {
    await writeFile(tmpPath, JSON.stringify(data, null, 2), { encoding: "utf-8", mode });
    const content = await readFile(tmpPath, "utf-8");
    JSON.parse(content);
    await rename(tmpPath, path);
  } catch (err) {
    try {
      await unlink(tmpPath);
    } catch {}
    throw err;
  }
}
