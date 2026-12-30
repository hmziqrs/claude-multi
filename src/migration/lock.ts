import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { getBaseDir } from "@/paths";

const STALE_LOCK_MS = 30 * 60 * 1000;
const LOCK_ATTEMPTS = 2;

interface LockOwner {
  pid: number;
  startedAt: string;
}

function getLockFile(): string {
  return join(getBaseDir(), ".claude-multi", ".migration.lock");
}

function errorCode(err: unknown): string | undefined {
  return (err as NodeJS.ErrnoException | null | undefined)?.code;
}

function isLockOwner(raw: unknown): raw is LockOwner {
  return typeof raw === "object" && raw !== null && "pid" in raw && typeof raw.pid === "number";
}

function isProcessAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err: unknown) {
    return errorCode(err) === "EPERM";
  }
}

function isHeldByLiveProcess(lockFile: string): boolean {
  try {
    const owner: unknown = JSON.parse(readFileSync(lockFile, "utf-8"));
    if (!isLockOwner(owner)) return false;
    const age = Date.now() - new Date(owner.startedAt).getTime();
    if (Number.isNaN(age) || age > STALE_LOCK_MS) return false;
    return isProcessAlive(owner.pid);
  } catch {
    return false;
  }
}

function writeExclusively(path: string, payload: string): boolean {
  try {
    writeFileSync(path, payload, { encoding: "utf-8", flag: "wx" });
    return true;
  } catch (err: unknown) {
    if (errorCode(err) !== "EEXIST") throw err;
    return false;
  }
}

function createLock(): boolean {
  const lockFile = getLockFile();
  const lockDir = dirname(lockFile);
  if (!existsSync(lockDir)) mkdirSync(lockDir, { recursive: true });
  const payload = JSON.stringify({
    pid: process.pid,
    startedAt: new Date().toISOString(),
  });

  for (let attempt = 0; attempt < LOCK_ATTEMPTS; attempt++) {
    if (writeExclusively(lockFile, payload)) return true;
    if (isHeldByLiveProcess(lockFile)) return false;
    rmSync(lockFile, { force: true });
  }
  return false;
}

function releaseLock(): void {
  try {
    rmSync(getLockFile(), { force: true });
  } catch {}
}

export async function withMigrationLock<T>(run: () => Promise<T>): Promise<T | null> {
  if (!createLock()) return null;
  try {
    return await run();
  } finally {
    releaseLock();
  }
}
