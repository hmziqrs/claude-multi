import { useReducer } from "react";
import { copyMcpServersBetweenInstances, removeCustomMcpServer, setCustomMcpServer, type Instance } from "@/config";
import { McpAction } from "@/constants";
import { toMessage } from "@/errors";
import { useConfig } from "@/ink/hooks/useConfig";
import { useMessage } from "@/ink/hooks/useMessage";
import { useNavigation } from "@/ink/hooks/useNavigation";
import { loadMcpSources, parseServerConfig, type McpSource } from "./sources";

export type McpStep =
  | "action"
  | "select"
  | "details"
  | "select-source"
  | "select-target"
  | "copying"
  | "add-name"
  | "add-config"
  | "remove-select"
  | "confirm-remove"
  | "removing"
  | "done";

interface McpState {
  step: McpStep;
  action: string | null;
  selectedInstance: string | null;
  sourceInstance: string | null;
  mcpSources: McpSource[];
  customName: string;
  pendingServer: string;
}

const INITIAL_STATE: McpState = {
  step: "action",
  action: null,
  selectedInstance: null,
  sourceInstance: null,
  mcpSources: [],
  customName: "",
  pendingServer: "",
};

const BACK_STEPS: Partial<Record<McpStep, McpStep>> = {
  details: "action",
  select: "action",
  "select-source": "action",
  "remove-select": "action",
  "add-name": "action",
  "add-config": "add-name",
  "select-target": "select-source",
  "confirm-remove": "remove-select",
};

function patchState(state: McpState, patch: Partial<McpState>): McpState {
  return { ...state, ...patch };
}

interface ServerChangeContext {
  state: McpState;
  findInstance: (name: string | null) => Instance | undefined;
  update: (patch: Partial<McpState>) => void;
  finish: (message: string) => void;
  failTo: (step: McpStep, err: unknown) => void;
}

function serverChanges({ state, findInstance, update, finish, failTo }: ServerChangeContext) {
  const { selectedInstance, sourceInstance, customName, pendingServer } = state;

  const submitConfig = async (value: string) => {
    if (!selectedInstance) return;
    try {
      const config = parseServerConfig(value);
      const instance = findInstance(selectedInstance);
      if (!instance) return;
      await setCustomMcpServer(instance.configDir, customName, config);
      finish(`Added custom MCP server '${customName}' to '${selectedInstance}'`);
    } catch (err: unknown) {
      failTo("add-config", err);
    }
  };

  const removeServer = async () => {
    const instance = findInstance(selectedInstance);
    if (!instance) return;
    update({ step: "removing" });
    try {
      await removeCustomMcpServer(instance.configDir, pendingServer);
      finish(`Removed custom MCP server '${pendingServer}' from '${selectedInstance}'`);
    } catch (err: unknown) {
      failTo("action", err);
    }
  };

  const copyTo = async (target: string) => {
    if (!sourceInstance) return;
    update({ step: "copying" });
    try {
      const kept = await copyMcpServersBetweenInstances(sourceInstance, target);
      const skipped = kept.length > 0 ? `. '${target}' keeps its own version of: ${kept.join(", ")}` : "";
      finish(`Copied MCP servers from '${sourceInstance}' to '${target}'${skipped}`);
    } catch (err: unknown) {
      failTo("action", err);
    }
  };

  return {
    submitConfig: (value: string) => void submitConfig(value),
    confirmRemoval: () => void removeServer(),
    askToRemove: (name: string) => update({ pendingServer: name, step: "confirm-remove" }),
    cancelRemoval: () => update({ step: "remove-select" }),
    copyTo: (name: string) => void copyTo(name),
  };
}

export function useMcpWizard(onBack: () => void) {
  const { instances } = useConfig();
  const [state, update] = useReducer(patchState, INITIAL_STATE);
  const { error, setError, success, setSuccess } = useMessage();
  const { step, action } = state;

  useNavigation(
    () => {
      const previous = BACK_STEPS[step];
      if (previous) update({ step: previous });
      else onBack();
    },
    { allowQuit: step !== "add-name" && step !== "add-config", isActive: step !== "removing" },
  );

  const findInstance = (name: string | null) => instances.find((i) => i.name === name);

  const finish = (message: string) => {
    setSuccess(message);
    update({ step: "done" });
  };

  const failTo = (nextStep: McpStep, err: unknown) => {
    setError(toMessage(err));
    update({ step: nextStep });
  };

  const chooseAction = (value: string) => {
    if (value === "cancel") {
      onBack();
    } else if (value !== McpAction.Copy) {
      update({ action: value, step: "select" });
    } else if (instances.length < 2) {
      setError("Need at least 2 instances to copy");
    } else {
      update({ action: value, step: "select-source" });
    }
  };

  const showSources = async (instanceName: string) => {
    const instance = findInstance(instanceName);
    const sources = instance ? await loadMcpSources(instance) : [];
    if (action !== "remove-custom") {
      update({ mcpSources: sources, step: "details" });
      return;
    }
    const customs = sources.filter((s) => s.source === "custom");
    if (customs.length === 0) {
      failTo("action", "No custom MCP servers found in this instance");
      return;
    }
    update({ mcpSources: customs, step: "remove-select" });
  };

  const selectInstance = async (name: string) => {
    update({ selectedInstance: name });
    if (action === "add") {
      update({ step: "add-name" });
      return;
    }
    try {
      await showSources(name);
    } catch (err: unknown) {
      failTo("action", err);
    }
  };

  const submitName = (value: string) => {
    if (!value.trim()) {
      setError("Server name cannot be empty");
      return;
    }
    update({ customName: value.trim(), step: "add-config" });
  };

  return {
    ...state,
    instances,
    error,
    success,
    chooseAction,
    submitName,
    selectSource: (name: string) => update({ sourceInstance: name, step: "select-target" }),
    selectInstance: (name: string) => void selectInstance(name),
    ...serverChanges({ state, findInstance, update, finish, failTo }),
  };
}

export type McpWizard = ReturnType<typeof useMcpWizard>;
