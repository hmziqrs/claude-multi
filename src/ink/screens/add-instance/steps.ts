import { CopyOption } from "@/constants";
import { providerHasRegions } from "@/templates";

export enum Step {
  Name = "name",
  ProviderSelect = "provider-select",
  ProviderRegion = "provider-region",
  ProviderApiKey = "provider-apikey",
  PathsConfirm = "paths-confirm",
  CopyOptions = "copy-options",
  SelectPlugins = "select-plugins",
  Autosync = "autosync",
  Creating = "creating",
  Done = "done",
}

export const STEP_TITLES: Record<Step, string> = {
  [Step.Name]: "Instance Name",
  [Step.ProviderSelect]: "Provider Template",
  [Step.ProviderRegion]: "Region",
  [Step.ProviderApiKey]: "API Key",
  [Step.PathsConfirm]: "Paths",
  [Step.CopyOptions]: "Copy Options",
  [Step.SelectPlugins]: "Select Plugins",
  [Step.Autosync]: "Sync Mode",
  [Step.Creating]: "Creating...",
  [Step.Done]: "Complete",
};

interface WizardState {
  useProvider: boolean;
  selectedProvider: string | null;
  copyOption: string;
}

const STEP_CONDITIONS: Partial<Record<Step, (state: WizardState) => boolean>> = {
  [Step.ProviderRegion]: ({ selectedProvider }) => selectedProvider !== null && providerHasRegions(selectedProvider),
  [Step.ProviderApiKey]: ({ useProvider }) => useProvider,
  [Step.SelectPlugins]: ({ copyOption }) => copyOption === CopyOption.SelectPlugins,
  [Step.Autosync]: ({ copyOption }) => copyOption === CopyOption.All || copyOption === CopyOption.SelectPlugins,
};

export function isSettled(step: Step): boolean {
  return step === Step.Creating || step === Step.Done;
}

function getVisibleSteps(state: WizardState): Step[] {
  return Object.values(Step).filter((step) => STEP_CONDITIONS[step]?.(state) ?? true);
}

export function stepNumber(step: Step, state: WizardState): number {
  const index = getVisibleSteps(state).indexOf(step);
  return index >= 0 ? Math.min(index + 1, getVisibleStepCount(state)) : 1;
}

export function getPrevStep(current: Step, state: WizardState): Step | null {
  const visible = getVisibleSteps(state);
  const index = visible.indexOf(current);
  return index > 0 ? (visible[index - 1] ?? null) : null;
}

export function getNextStep(current: Step, state: WizardState): Step | null {
  const visible = getVisibleSteps(state);
  const index = visible.indexOf(current);
  return index >= 0 ? (visible[index + 1] ?? null) : null;
}

export function getVisibleStepCount(state: WizardState): number {
  return getVisibleSteps(state).filter((step) => !isSettled(step)).length;
}
