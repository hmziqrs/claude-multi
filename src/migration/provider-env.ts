import type { Instance } from "@/config";
import { toMessage } from "@/errors";
import { printError } from "@/output";
import { needsProviderTemplateSync, syncProviderEnvToSettings, type TunableEnvPolicy } from "@/templates";

export function hasProviderEnvDrift(instance: Instance): boolean {
  return needsProviderTemplateSync(instance.configDir, {
    providerTemplate: instance.providerTemplate,
    providerRegion: instance.providerRegion,
  });
}

export function syncInstanceEnv(instance: Instance, tunablePolicy: TunableEnvPolicy, failedAction: string): void {
  try {
    const result = syncProviderEnvToSettings(instance.configDir, {
      providerTemplate: instance.providerTemplate,
      providerRegion: instance.providerRegion,
      tunablePolicy,
    });

    if (result.status === "skipped") return;
    if (result.region) instance.providerRegion = result.region;
    if (!instance.providerTemplate && result.providerName) {
      instance.providerTemplate = result.providerName;
    }
  } catch (err: unknown) {
    printError(`[migration] Failed to ${failedAction} for '${instance.name}': ${toMessage(err)}`);
  }
}
