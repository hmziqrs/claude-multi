import { CopyOption } from "@/constants";
import { providerHasRegions } from "@/templates";
import { Step } from "./steps";

export interface CreatedPaths {
  configDir: string;
  binaryPath: string;
}

export interface AddInstanceState {
  step: Step;
  name: string;
  error: string;
  useProvider: boolean;
  selectedProvider: string | null;
  selectedRegion: string | null;
  apiKey: string;
  copyOption: string;
  selectedPluginIds: string[];
  result: CreatedPaths | null;
}

export type AddInstanceAction =
  | { type: "SET_STEP"; step: Step }
  | { type: "SET_ERROR"; error: string }
  | { type: "SELECT_PROVIDER"; provider: string | null }
  | { type: "PATCH"; values: Partial<Omit<AddInstanceState, "step" | "error" | "useProvider" | "selectedProvider">> };

function selectProvider(state: AddInstanceState, provider: string | null): AddInstanceState {
  const keepsRegion = provider !== null && providerHasRegions(provider);
  return {
    ...state,
    selectedProvider: provider,
    useProvider: provider !== null,
    selectedRegion: keepsRegion ? state.selectedRegion : null,
  };
}

export function reducer(state: AddInstanceState, action: AddInstanceAction): AddInstanceState {
  if (action.type === "SET_STEP") return { ...state, step: action.step, error: "" };
  if (action.type === "SET_ERROR") return { ...state, error: action.error };
  if (action.type === "PATCH") return { ...state, ...action.values };
  return selectProvider(state, action.provider);
}

export function initialState(initialName?: string): AddInstanceState {
  const name = initialName ?? "";
  return {
    step: name === "" ? Step.Name : Step.ProviderSelect,
    name,
    error: "",
    useProvider: false,
    selectedProvider: null,
    selectedRegion: null,
    apiKey: "",
    copyOption: CopyOption.None,
    selectedPluginIds: [],
    result: null,
  };
}

export function validateName(value: string, existing: { name: string }[]): string | null {
  if (!value.trim()) return "Name is required";
  if (!/^[a-zA-Z0-9-_]+$/.test(value)) return "Only letters, numbers, hyphens, underscores allowed";
  if (existing.some((instance) => instance.name === value)) return `Instance '${value}' already exists`;
  return null;
}
