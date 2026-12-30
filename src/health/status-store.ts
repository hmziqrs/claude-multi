import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { getBaseDir } from "@/paths";
import type { HealthStatus } from "./types";

function getHealthFile(): string {
  return join(getBaseDir(), ".claude-multi", "health-status.json");
}

function emptyStatus(): HealthStatus {
  return { lastChecked: "", issues: [] };
}

export function loadHealthStatus(): HealthStatus {
  const healthFile = getHealthFile();
  if (!existsSync(healthFile)) return emptyStatus();
  try {
    const status = JSON.parse(readFileSync(healthFile, "utf-8")) as HealthStatus | null;
    return Array.isArray(status?.issues) ? status : emptyStatus();
  } catch {
    return emptyStatus();
  }
}

export function saveHealthStatus(status: HealthStatus): void {
  const dir = join(getBaseDir(), ".claude-multi");
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const healthFile = getHealthFile();
  const tmpPath = `${healthFile}.tmp.${randomBytes(4).toString("hex")}`;
  try {
    writeFileSync(tmpPath, JSON.stringify(status, null, 2), "utf-8");
    JSON.parse(readFileSync(tmpPath, "utf-8"));
    renameSync(tmpPath, healthFile);
  } catch (err) {
    try {
      unlinkSync(tmpPath);
    } catch {}
    throw err;
  }
}

export function dismissIssue(id: string): void {
  const status = loadHealthStatus();
  const issue = status.issues.find((i) => i.id === id);
  if (!issue) return;
  issue.dismissed = true;
  saveHealthStatus(status);
}

export function dismissAllIssues(): void {
  const status = loadHealthStatus();
  for (const issue of status.issues) {
    issue.dismissed = true;
  }
  saveHealthStatus(status);
}
