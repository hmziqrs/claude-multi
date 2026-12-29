import { homedir } from "node:os";
import { join } from "node:path";
import {
  copyAllFromDefault,
  copySelectedPlugins,
  copySettingsFromDefault,
  initializeInstanceState,
  listDefaultPlugins,
  mergeProviderEnv,
  removeInstance,
  type Instance,
} from "@/config";
import { CopyOption, PluginCategory, SyncMode } from "@/constants";
import { resyncLinks } from "@/ink/util/resync-links";
import { getProviderTemplate, providerHasRegions, resolveRegionTemplate } from "@/templates";
import { getClaudeMultiVersion } from "@/version";
import { createWrapper, getDefaultBinaryPath, removeWrapper } from "@/wrapper";
import type { AddInstanceState } from "./state";

export interface CopyChoice {
  copyOption: string;
  syncMode: SyncMode;
}

export function instanceConfigDir(name: string): string {
  return join(homedir(), `.claude-${name}`);
}

function providerFields({ useProvider, selectedProvider, selectedRegion }: AddInstanceState): Partial<Instance> {
  if (!useProvider || selectedProvider === null) return {};
  const hasRegion = selectedRegion !== null && providerHasRegions(selectedProvider);
  return { providerTemplate: selectedProvider, ...(hasRegion ? { providerRegion: selectedRegion } : {}) };
}

function buildInstance(state: AddInstanceState, syncMode: SyncMode): Instance {
  return {
    name: state.name,
    configDir: instanceConfigDir(state.name),
    binaryPath: getDefaultBinaryPath(state.name),
    createdAt: new Date().toISOString(),
    autoSync: syncMode === SyncMode.Auto,
    syncMode,
    createdWithVersion: getClaudeMultiVersion(),
    ...providerFields(state),
  };
}

async function installSelectedPlugins(configDir: string, ids: string[], syncMode: SyncMode): Promise<void> {
  await copySettingsFromDefault(configDir);
  const defaults = listDefaultPlugins();
  const selections = ids.map((id) => {
    const plugin = defaults.find((p) => p.id === id);
    return { id, category: plugin?.category ?? PluginCategory.External };
  });
  if (selections.length > 0) await copySelectedPlugins(configDir, selections);
  await resyncLinks(configDir, syncMode);
}

async function copyDefaults(configDir: string, choice: CopyChoice, pluginIds: string[]): Promise<void> {
  if (choice.copyOption === CopyOption.SelectPlugins) {
    await installSelectedPlugins(configDir, pluginIds, choice.syncMode);
  } else if (choice.copyOption === CopyOption.All) {
    await copyAllFromDefault(configDir, choice.syncMode);
  } else if (choice.copyOption === CopyOption.Settings) {
    await copySettingsFromDefault(configDir);
  }
}

async function applyProvider(configDir: string, state: AddInstanceState): Promise<void> {
  const { useProvider, selectedProvider, selectedRegion, apiKey } = state;
  if (!useProvider || selectedProvider === null) return;
  const template = getProviderTemplate(selectedProvider);
  if (!template) return;
  const usesRegion = selectedRegion !== null && providerHasRegions(selectedProvider);
  await mergeProviderEnv(configDir, usesRegion ? resolveRegionTemplate(template, selectedRegion) : template, apiKey);
}

export async function createFromWizard(
  state: AddInstanceState,
  choice: CopyChoice,
  addInstance: (instance: Instance) => Promise<void>,
): Promise<Instance> {
  const instance = buildInstance(state, choice.syncMode);
  let addedToConfig = false;
  let createdWrapper = false;
  try {
    await addInstance(instance);
    addedToConfig = true;
    await createWrapper(instance);
    createdWrapper = true;
    await initializeInstanceState(instance.configDir);
    await copyDefaults(instance.configDir, choice, state.selectedPluginIds);
    await applyProvider(instance.configDir, state);
    return instance;
  } catch (err: unknown) {
    if (addedToConfig) await removeInstance(instance.name).catch(() => {});
    if (createdWrapper) removeWrapper(instance.binaryPath);
    throw err;
  }
}
