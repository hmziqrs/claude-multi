import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { detectBrokenSymlinks } from "@/config";
import type { Instance } from "@/config";
import { LEGACY_INSTANCE_VERSION } from "@/migration";
import { detectRegionFromBaseUrl, getProviderRegions, providerHasRegions } from "@/templates";
import { extractClaudePathFromWrapper } from "@/wrapper";
import type { IssueDraft } from "./types";

function configDirMissingIssue(inst: Instance): IssueDraft {
  return {
    id: `configdir-missing-${inst.name}`,
    severity: "error",
    category: "config",
    title: "Config directory missing",
    message: `Instance '${inst.name}' configDir does not exist: ${inst.configDir}`,
    detail: inst.configDir,
    instanceName: inst.name,
    resolutionHint: "Remove this instance or recreate the directory",
  };
}

function binaryMissingIssue(inst: Instance): IssueDraft | null {
  if (existsSync(inst.binaryPath)) return null;
  return {
    id: `binary-missing-${inst.name}`,
    severity: "warning",
    category: "binary",
    title: "Binary not found",
    message: `Wrapper script missing: ${inst.binaryPath}`,
    detail: inst.binaryPath,
    instanceName: inst.name,
    resolutionHint: "Remove the instance and add it again. The config directory is kept",
  };
}

function corruptSettingsIssue(inst: Instance, settingsFile: string): IssueDraft {
  return {
    id: `settings-corrupt-${inst.name}`,
    severity: "warning",
    category: "settings",
    title: "Corrupted settings.json",
    message: `Instance '${inst.name}' has an invalid settings.json`,
    detail: settingsFile,
    instanceName: inst.name,
    resolutionHint: "Fix or delete the corrupted settings.json",
  };
}

function regionMismatchIssue(inst: Instance, settings: Record<string, unknown> | null): IssueDraft | null {
  if (!settings || !inst.providerTemplate || !providerHasRegions(inst.providerTemplate)) return null;

  const env = settings.env as Record<string, string> | undefined;
  const actualUrl = env?.ANTHROPIC_BASE_URL;
  const actualRegion = actualUrl ? detectRegionFromBaseUrl(actualUrl) : null;
  if (!inst.providerRegion || !actualRegion || inst.providerRegion === actualRegion) return null;

  const expectedUrl = getProviderRegions(inst.providerTemplate)?.[inst.providerRegion]?.baseUrl;
  return {
    id: `region-mismatch-${inst.name}`,
    severity: "warning",
    category: "settings",
    title: "Region URL mismatch",
    message: `Instance '${inst.name}' stored region is ${inst.providerRegion} but base URL points to ${actualRegion}`,
    detail: `Stored region: ${inst.providerRegion} (${expectedUrl})\nActual URL: ${actualUrl}`,
    instanceName: inst.name,
    resolutionHint: `Edit settings.json to set ANTHROPIC_BASE_URL to ${expectedUrl}, or run 'claude-multi doctor fix'`,
  };
}

function settingsIssue(inst: Instance): IssueDraft | null {
  const settingsFile = join(inst.configDir, "settings.json");
  if (!existsSync(settingsFile)) return null;

  let settings: Record<string, unknown> | null;
  try {
    settings = JSON.parse(readFileSync(settingsFile, "utf-8")) as Record<string, unknown> | null;
  } catch {
    return corruptSettingsIssue(inst, settingsFile);
  }
  return regionMismatchIssue(inst, settings);
}

function brokenSymlinksIssue(inst: Instance): IssueDraft | null {
  const { broken } = detectBrokenSymlinks(inst.configDir);
  if (broken.length === 0) return null;
  return {
    id: `broken-symlinks-${inst.name}`,
    severity: "warning",
    category: "symlink",
    title: "Broken symlinks",
    message: `Instance '${inst.name}' has broken symlinks: ${broken.join(", ")}`,
    detail: broken.join(", "),
    instanceName: inst.name,
    resolutionHint: "Re-sync symlinks from the home screen",
  };
}

function wrongClaudeBinaryIssue(inst: Instance, expectedClaudePath: string | null): IssueDraft | null {
  if (!existsSync(inst.binaryPath) || !expectedClaudePath) return null;

  try {
    const currentBin = extractClaudePathFromWrapper(readFileSync(inst.binaryPath, "utf-8"));
    if (!currentBin || currentBin === expectedClaudePath) return null;
    return {
      id: `wrong-claude-version-${inst.name}`,
      severity: "error",
      category: "version",
      title: "Wrong Claude binary",
      message: `Instance '${inst.name}' uses a Claude version that may break 3rd-party providers`,
      detail: `Current: ${currentBin}\nExpected: ${expectedClaudePath}`,
      instanceName: inst.name,
      resolutionHint: "Run 'claude-multi doctor fix' or press ! from the home screen",
    };
  } catch {
    return null;
  }
}

function outdatedInstanceIssue(inst: Instance, currentVersion: string): IssueDraft | null {
  const created = inst.createdWithVersion;
  if (!created || created === LEGACY_INSTANCE_VERSION || created === currentVersion) return null;
  return {
    id: `instance-outdated-${inst.name}`,
    severity: "info",
    category: "version",
    title: "Instance on older version",
    message: `Instance '${inst.name}' created with v${created}, current is v${currentVersion}`,
    detail: null,
    instanceName: inst.name,
    resolutionHint: "Run 'claude-multi doctor fix' to migrate",
  };
}

interface ExpectedVersions {
  claudePath: string | null;
  claudeMultiVersion: string;
}

export function instanceIssues(inst: Instance, { claudePath, claudeMultiVersion }: ExpectedVersions): IssueDraft[] {
  if (!existsSync(inst.configDir)) return [configDirMissingIssue(inst)];

  return [
    binaryMissingIssue(inst),
    settingsIssue(inst),
    brokenSymlinksIssue(inst),
    wrongClaudeBinaryIssue(inst, claudePath),
    outdatedInstanceIssue(inst, claudeMultiVersion),
  ].filter((issue) => issue !== null);
}
