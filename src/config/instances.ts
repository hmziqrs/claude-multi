import { resolve } from "node:path";
import { canConvertSyncMode, SyncMode } from "@/constants";
import { ClaudeMultiError, ErrorCode } from "@/errors";
import { loadConfig, saveConfigAtomic } from "./store";
import { halfSyncPluginsAndSkills, syncPluginsAndSkills, unsyncPluginsAndSkills } from "./sync";
import { getSyncMode, syncModeLabel } from "./sync-mode";
import type { Instance } from "./types";

const SAFE_INSTANCE_NAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

function validateInstanceName(name: string): void {
  if (!name || !SAFE_INSTANCE_NAME_RE.test(name) || name.includes("..")) {
    throw new ClaudeMultiError(
      ErrorCode.INVALID_INPUT,
      `Invalid instance name '${name}'. Use letters, numbers, hyphens, underscores, or dots (no path separators or '..').`,
    );
  }
}

function findPathConflict(instances: Instance[], { configDir, binaryPath }: Instance): string | null {
  for (const other of instances) {
    if (resolve(other.configDir) === resolve(configDir)) {
      return `Instance '${other.name}' already uses the config directory ${configDir}`;
    }
    if (resolve(other.binaryPath) === resolve(binaryPath)) {
      return `Instance '${other.name}' already uses the binary path ${binaryPath}`;
    }
  }
  return null;
}

export async function addInstance(instance: Instance): Promise<void> {
  validateInstanceName(instance.name);
  const config = await loadConfig();

  if (config.instances.some((i) => i.name === instance.name)) {
    throw new ClaudeMultiError(ErrorCode.INSTANCE_ALREADY_EXISTS, `Instance '${instance.name}' already exists`);
  }

  const conflict = findPathConflict(config.instances, instance);
  if (conflict) throw new ClaudeMultiError(ErrorCode.INSTANCE_ALREADY_EXISTS, conflict);

  config.instances.push(instance);
  await saveConfigAtomic(config);
}

export async function removeInstance(name: string): Promise<Instance | null> {
  const config = await loadConfig();
  const index = config.instances.findIndex((i) => i.name === name);
  if (index === -1) return null;

  const [removed] = config.instances.splice(index, 1);
  await saveConfigAtomic(config);
  return removed ?? null;
}

export async function getInstance(name: string): Promise<Instance | null> {
  const config = await loadConfig();
  return config.instances.find((i) => i.name === name) ?? null;
}

export async function listInstances(): Promise<Instance[]> {
  const config = await loadConfig();
  return config.instances;
}

async function applySyncMode(configDir: string, from: SyncMode, to: SyncMode): Promise<void> {
  switch (to) {
    case SyncMode.Auto:
      await syncPluginsAndSkills(configDir);
      return;
    case SyncMode.HalfManual:
      if (from === SyncMode.Auto) await halfSyncPluginsAndSkills(configDir);
      return;
    case SyncMode.FullManual:
      await unsyncPluginsAndSkills(configDir);
  }
}

export async function updateInstanceSyncMode(name: string, newMode: SyncMode): Promise<Instance | null> {
  const config = await loadConfig();
  const instance = config.instances.find((i) => i.name === name);
  if (!instance) return null;

  const currentMode = getSyncMode(instance);
  if (currentMode === newMode) return instance;
  if (!canConvertSyncMode(currentMode, newMode)) {
    throw new ClaudeMultiError(
      ErrorCode.SYMLINK_CONFLICT,
      `Cannot convert from ${syncModeLabel(currentMode)} to ${syncModeLabel(newMode)}. Only downgrades are allowed.`,
    );
  }

  await applySyncMode(instance.configDir, currentMode, newMode);
  instance.syncMode = newMode;
  instance.autoSync = newMode === SyncMode.Auto;
  await saveConfigAtomic(config);
  return instance;
}
