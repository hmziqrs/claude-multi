import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { TUNABLE_ENV_VARS } from "@/constants/env";
import { writeJsonFileAtomicSync } from "@/util/json-file";
import { getAuthEnvVar, getProviderTemplate } from "./catalog";
import { detectProvider } from "./detect";
import { LEGACY_ENV_DEFAULTS } from "./legacy-defaults";
import { detectRegionFromBaseUrl, getProviderRegions, providerHasRegions, resolveRegionTemplate } from "./regions";
import type { AuthEnvVar } from "./types";

export type TunableEnvPolicy = "preserve-custom" | "overwrite-legacy-defaults";

const STALE_ENV_VARS = new Set([
  "ANTHROPIC_SMALL_FAST_MODEL",
  "CLAUDE_CODE_SUBAGENT_MODEL",
  "ENABLE_THINKING",
  "REASONING_EFFORT",
  "ENABLE_STREAMING",
]);

interface ProviderEnvSyncOptions {
  providerTemplate?: string;
  providerRegion?: string;
  tunablePolicy?: TunableEnvPolicy;
  dryRun?: boolean;
}

type ProviderEnvSyncStatus = "synced" | "unchanged" | "skipped";

export interface ProviderEnvSyncResult {
  status: ProviderEnvSyncStatus;
  providerName: string | null;
  region: string | null;
  reason?: "no-settings" | "unknown-provider";
}

type Env = Record<string, string>;

interface EnvSync {
  providerName: string;
  templateEnv: Env;
  existingEnv: Env;
  authEnvVar: AuthEnvVar;
  region: string | null;
  policy: TunableEnvPolicy;
}

function skipped(
  providerName: string | null,
  reason: NonNullable<ProviderEnvSyncResult["reason"]>,
): ProviderEnvSyncResult {
  return { status: "skipped", providerName, region: null, reason };
}

function isLegacyDefault(providerName: string, key: string, value: string): boolean {
  return LEGACY_ENV_DEFAULTS[providerName]?.[key]?.includes(value) ?? false;
}

function syncRegion(providerName: string, baseUrl: string | undefined, storedRegion?: string): string | null {
  const regions = getProviderRegions(providerName);
  if (!regions) return null;
  const candidate = detectRegionFromBaseUrl(baseUrl ?? "") ?? storedRegion;
  return candidate && candidate in regions ? candidate : null;
}

function carriedOutputLimit({ providerName, existingEnv }: EnvSync): Env {
  const legacyOutput = existingEnv.MAX_OUTPUT_TOKENS;
  if (
    !legacyOutput ||
    existingEnv.CLAUDE_CODE_MAX_OUTPUT_TOKENS ||
    isLegacyDefault(providerName, "MAX_OUTPUT_TOKENS", legacyOutput)
  ) {
    return {};
  }
  return { CLAUDE_CODE_MAX_OUTPUT_TOKENS: legacyOutput };
}

function keptCustomBaseUrl({ providerName, region, existingEnv }: EnvSync): Env {
  const baseUrl = existingEnv.ANTHROPIC_BASE_URL;
  if (!providerHasRegions(providerName) || region !== null || !baseUrl) return {};
  return { ANTHROPIC_BASE_URL: baseUrl };
}

function keptTunables({ providerName, policy, templateEnv, existingEnv }: EnvSync): Env {
  const kept: Env = {};
  for (const key of TUNABLE_ENV_VARS) {
    const value = existingEnv[key];
    if (value === undefined || value === templateEnv[key]) continue;
    if (policy === "overwrite-legacy-defaults" && isLegacyDefault(providerName, key, value)) continue;
    kept[key] = value;
  }
  return kept;
}

function dropStaleVars(env: Env, { providerName, policy, templateEnv }: EnvSync): void {
  delete env.MAX_OUTPUT_TOKENS;

  for (const key of STALE_ENV_VARS) {
    if (!(key in templateEnv)) delete env[key];
  }

  if (policy !== "overwrite-legacy-defaults") return;
  for (const key of Object.keys(LEGACY_ENV_DEFAULTS[providerName] ?? {})) {
    const value = env[key];
    if (!(key in templateEnv) && value !== undefined && isLegacyDefault(providerName, key, value)) delete env[key];
  }
}

function mergeEnv(sync: EnvSync): Env {
  const merged: Env = {
    ...sync.existingEnv,
    ...sync.templateEnv,
    [sync.authEnvVar]: sync.existingEnv[sync.authEnvVar] ?? "",
    ...carriedOutputLimit(sync),
    ...keptCustomBaseUrl(sync),
    ...keptTunables(sync),
  };
  dropStaleVars(merged, sync);
  return merged;
}

export function syncProviderEnvToSettings(
  configDir: string,
  options: ProviderEnvSyncOptions = {},
): ProviderEnvSyncResult {
  const providerName = options.providerTemplate ?? detectProvider(configDir);
  if (!providerName) return skipped(null, "unknown-provider");

  const template = getProviderTemplate(providerName);
  if (!template) return skipped(providerName, "unknown-provider");

  const settingsFile = join(configDir, "settings.json");
  if (!existsSync(settingsFile)) return skipped(providerName, "no-settings");

  const existing = JSON.parse(readFileSync(settingsFile, "utf-8")) as Record<string, unknown>;
  const before = JSON.stringify(existing, null, 2);
  const existingEnv = (existing.env as Env | undefined) ?? {};
  const region = syncRegion(providerName, existingEnv.ANTHROPIC_BASE_URL, options.providerRegion);
  const { settings } = region ? resolveRegionTemplate(template, region) : template;

  existing.env = mergeEnv({
    providerName,
    templateEnv: settings.env,
    existingEnv,
    authEnvVar: getAuthEnvVar(template),
    region,
    policy: options.tunablePolicy ?? "preserve-custom",
  });
  existing.includeCoAuthoredBy = settings.includeCoAuthoredBy;
  existing.alwaysThinkingEnabled = settings.alwaysThinkingEnabled;

  const after = JSON.stringify(existing, null, 2);
  if (after !== before && !options.dryRun) {
    writeJsonFileAtomicSync(settingsFile, existing);
  }

  return { status: after !== before ? "synced" : "unchanged", providerName, region };
}

export function needsProviderTemplateSync(
  configDir: string,
  options: Omit<ProviderEnvSyncOptions, "dryRun"> = {},
): boolean {
  try {
    const result = syncProviderEnvToSettings(configDir, {
      ...options,
      tunablePolicy: options.tunablePolicy ?? "overwrite-legacy-defaults",
      dryRun: true,
    });
    return (
      result.status === "synced" ||
      (result.region !== null && result.providerName !== null && result.region !== options.providerRegion)
    );
  } catch {
    return false;
  }
}
