import { getSyncMode, syncModeLabel, type Instance } from "@/config";
import { SyncMode, availableSyncModeConversions } from "@/constants";
import { ClaudeMultiError, ErrorCode } from "@/errors";
import type { TemplateMismatchStatus, WrapperMismatchStatus } from "@/ink/util/instance-diagnostics";

export const ACTION_VALUES = {
  SyncTemplate: "sync-template",
  UpdateWrapper: "update-wrapper",
  OverrideWrapper: "override-wrapper",
  Back: "back",
} as const;

const CONVERT_PREFIX = "convert:";

const TEMPLATE_STATUS_LABELS: Record<TemplateMismatchStatus, string> = {
  match: "✓ up to date",
  mismatch: "⚠ mismatch detected",
  unknown: "? unknown",
};

const WRAPPER_STATUS_LABELS: Record<WrapperMismatchStatus, string> = {
  match: "✓ up to date",
  mismatch: "⚠ mismatch detected",
  missing: "✗ wrapper missing",
  unknown: "? unknown",
};

export interface Diagnostics {
  providerName: string | null;
  templateStatus: TemplateMismatchStatus;
  wrapperStatus: WrapperMismatchStatus;
}

interface InstanceOperations {
  syncTemplateEnv: (instance: Instance) => Promise<void>;
  regenerateWrapper: (instance: Instance) => Promise<void>;
  toggleSyncMode: (name: string, mode: SyncMode) => Promise<void>;
}

export function buildActionOptions(instance: Instance, diagnostics: Diagnostics) {
  const { providerName, templateStatus, wrapperStatus } = diagnostics;
  const options: { label: string; value: string }[] = [];
  if (providerName) {
    options.push({
      label: `🔄 Update settings template  [${TEMPLATE_STATUS_LABELS[templateStatus]}]`,
      value: ACTION_VALUES.SyncTemplate,
    });
  }
  options.push({
    label: `🔧 Update alias wrapper  [${WRAPPER_STATUS_LABELS[wrapperStatus]}]`,
    value: ACTION_VALUES.UpdateWrapper,
  });
  if (wrapperStatus === "mismatch" || wrapperStatus === "missing") {
    options.push({ label: "🔨 Override alias to standard", value: ACTION_VALUES.OverrideWrapper });
  }
  for (const mode of availableSyncModeConversions(getSyncMode(instance))) {
    options.push({ label: `🔄 Convert to ${syncModeLabel(mode)}`, value: `${CONVERT_PREFIX}${mode}` });
  }
  options.push({ label: "← Back", value: ACTION_VALUES.Back });
  return options;
}

async function convertSyncMode(rawMode: string, instance: Instance, operations: InstanceOperations): Promise<string> {
  const mode = Object.values(SyncMode).find((candidate) => candidate === rawMode);
  if (mode === undefined) throw new ClaudeMultiError(ErrorCode.INVALID_INPUT, `Invalid sync mode: ${rawMode}`);
  await operations.toggleSyncMode(instance.name, mode);
  return `Sync mode set to ${syncModeLabel(mode)} for '${instance.name}'`;
}

export async function runInstanceAction(
  value: string,
  instance: Instance,
  operations: InstanceOperations,
): Promise<string> {
  if (value.startsWith(CONVERT_PREFIX)) {
    return convertSyncMode(value.slice(CONVERT_PREFIX.length), instance, operations);
  }
  if (value === ACTION_VALUES.SyncTemplate) {
    await operations.syncTemplateEnv(instance);
    return `Settings template updated for '${instance.name}'`;
  }
  await operations.regenerateWrapper(instance);
  return `Alias wrapper regenerated for '${instance.name}'`;
}
