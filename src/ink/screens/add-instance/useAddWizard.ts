import { useReducer, type Dispatch } from "react";
import { useInput } from "ink";
import { hasDefaultClaudeConfig, listDefaultPlugins } from "@/config";
import { CopyOption, SyncMode } from "@/constants";
import { toMessage } from "@/errors";
import { useConfig } from "@/ink/hooks/useConfig";
import { useNavigation } from "@/ink/hooks/useNavigation";
import { getProviderTemplate, providerHasRegions } from "@/templates";
import { createFromWizard } from "./create";
import { initialState, reducer, validateName, type AddInstanceAction, type AddInstanceState } from "./state";
import { Step, getNextStep, getPrevStep, isSettled } from "./steps";

function isBlankEntry({ step, name, apiKey }: AddInstanceState): boolean {
  if (step === Step.Name) return !name.trim();
  return step === Step.ProviderApiKey && !apiKey.trim();
}

function useWizardKeys(state: AddInstanceState, dispatch: Dispatch<AddInstanceAction>, onBack: () => void): void {
  const creating = state.step === Step.Creating;
  const typing = state.step === Step.Name || state.step === Step.ProviderApiKey;

  useNavigation(onBack, { isActive: !creating, allowQuit: !typing && !creating });

  const goBack = () => {
    const previous = getPrevStep(state.step, state);
    if (previous) dispatch({ type: "SET_STEP", step: previous });
    else onBack();
  };

  const goForward = () => {
    if (isBlankEntry(state)) return;
    const next = getNextStep(state.step, state);
    if (next && !isSettled(next)) dispatch({ type: "SET_STEP", step: next });
  };

  useInput((_input, key) => {
    if (!key.shift || isSettled(state.step)) return;
    if (key.leftArrow) goBack();
    if (key.rightArrow) goForward();
  });
}

function entryHandlers(dispatch: Dispatch<AddInstanceAction>, existing: { name: string }[]) {
  const goTo = (step: Step) => dispatch({ type: "SET_STEP", step });
  const fail = (error: string) => dispatch({ type: "SET_ERROR", error });

  return {
    submitName(value: string) {
      const error = validateName(value, existing);
      if (error !== null) {
        fail(error);
        return;
      }
      dispatch({ type: "PATCH", values: { name: value } });
      goTo(Step.ProviderSelect);
    },
    selectProvider(value: string) {
      const provider = value === CopyOption.None ? null : value;
      dispatch({ type: "SELECT_PROVIDER", provider });
      if (provider === null) goTo(Step.PathsConfirm);
      else goTo(providerHasRegions(provider) ? Step.ProviderRegion : Step.ProviderApiKey);
    },
    selectRegion(value: string) {
      dispatch({ type: "PATCH", values: { selectedRegion: value } });
      goTo(Step.ProviderApiKey);
    },
    submitApiKey(value: string) {
      if (!value.trim()) {
        fail("API key is required");
        return;
      }
      dispatch({ type: "PATCH", values: { apiKey: value } });
      goTo(Step.PathsConfirm);
    },
    confirmPaths() {
      goTo(Step.CopyOptions);
    },
    rejectPaths() {
      fail("To choose other paths, quit and run: claude-multi add <name> --config <dir> --binary <path>");
    },
    submitPlugins(ids: string[]) {
      if (ids.length === 0) {
        fail("Select at least one plugin, or go back and choose a different option.");
        return;
      }
      dispatch({ type: "PATCH", values: { selectedPluginIds: ids } });
      goTo(Step.Autosync);
    },
  };
}

export function useAddWizard(onBack: () => void, initialName?: string) {
  const { instances, addInstance, reload } = useConfig();
  const [state, dispatch] = useReducer(reducer, initialName, initialState);
  useWizardKeys(state, dispatch, onBack);

  const create = async (copyOption: string, syncMode: SyncMode) => {
    dispatch({ type: "SET_STEP", step: Step.Creating });
    try {
      const { configDir, binaryPath } = await createFromWizard(state, { copyOption, syncMode }, addInstance);
      dispatch({ type: "PATCH", values: { result: { configDir, binaryPath } } });
      dispatch({ type: "SET_STEP", step: Step.Done });
    } catch (err: unknown) {
      await reload();
      dispatch({ type: "SET_STEP", step: Step.Name });
      dispatch({ type: "SET_ERROR", error: toMessage(err) });
    }
  };

  const selectCopyOption = (value: string) => {
    dispatch({ type: "PATCH", values: { copyOption: value } });
    if (value === CopyOption.SelectPlugins) dispatch({ type: "SET_STEP", step: Step.SelectPlugins });
    else if (value === CopyOption.All) dispatch({ type: "SET_STEP", step: Step.Autosync });
    else void create(value, SyncMode.FullManual);
  };

  return {
    ...entryHandlers(dispatch, instances),
    state,
    onBack,
    selectCopyOption,
    startFresh: () => void create(CopyOption.None, SyncMode.FullManual),
    selectSyncMode: (mode: SyncMode) => void create(state.copyOption, mode),
    defaultPlugins: listDefaultPlugins(),
    hasDefaultConfig: hasDefaultClaudeConfig(),
    providerWarning: state.selectedProvider === null ? undefined : getProviderTemplate(state.selectedProvider)?.warning,
  };
}

export type AddWizard = ReturnType<typeof useAddWizard>;
