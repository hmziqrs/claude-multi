import { useState } from "react";
import { isHalfManualSync, isPluginsSymlinked, type PluginInfo } from "@/config";
import { PluginAction } from "@/constants";
import { toMessage } from "@/errors";
import { useConfig } from "@/ink/hooks/useConfig";
import { useMessage } from "@/ink/hooks/useMessage";
import { useNavigation } from "@/ink/hooks/useNavigation";
import { applyPluginChange, loadPlugins, type ChangeAction, type MenuAction } from "./actions";

export type PluginStep =
  | "action"
  | "select-instance"
  | "select-plugins"
  | "confirm-remove"
  | "removing"
  | "symlink-warning"
  | "plugin-list"
  | "done";

const BACK_STEPS: Partial<Record<PluginStep, PluginStep>> = {
  "select-instance": "action",
  "select-plugins": "action",
  "plugin-list": "action",
  "symlink-warning": "action",
  "confirm-remove": "select-plugins",
};

export function usePluginWizard(onBack: () => void) {
  const { instances, reload } = useConfig();
  const [step, setStep] = useState<PluginStep>("action");
  const [action, setAction] = useState<MenuAction | null>(null);
  const [selectedInstance, setSelectedInstance] = useState<string | null>(null);
  const [plugins, setPlugins] = useState<PluginInfo[]>([]);
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const { error, setError, success, setSuccess } = useMessage();

  useNavigation(
    () => {
      const previous = BACK_STEPS[step];
      if (previous) setStep(previous);
      else onBack();
    },
    { isActive: step !== "removing" },
  );

  const findInstance = (name: string) => instances.find((i) => i.name === name);

  const failToMenu = (message: string) => {
    setError(message);
    setStep("action");
  };

  const chooseAction = (value: string) => {
    if (value === "cancel") {
      onBack();
      return;
    }
    setAction(value as MenuAction);
    setStep("select-instance");
  };

  const openPlugins = (chosen: MenuAction, configDir: string) => {
    try {
      setPlugins(loadPlugins(chosen, configDir));
      setStep(chosen === PluginAction.List ? "plugin-list" : "select-plugins");
    } catch (err: unknown) {
      failToMenu(toMessage(err));
    }
  };

  const selectInstance = (name: string) => {
    setSelectedInstance(name);
    const instance = findInstance(name);
    if (!instance || !action) return;
    const modifies = action !== PluginAction.List;
    if (modifies && (isPluginsSymlinked(instance.configDir) || isHalfManualSync(instance.configDir))) {
      setStep("symlink-warning");
      return;
    }
    openPlugins(action, instance.configDir);
  };

  const apply = async (chosen: ChangeAction, selectedIds: string[]) => {
    const instance = selectedInstance ? findInstance(selectedInstance) : undefined;
    if (!instance) return;
    try {
      const change = { configDir: instance.configDir, instanceName: instance.name, selectedIds, plugins };
      setSuccess(await applyPluginChange(chosen, change));
      await reload();
      setStep("done");
    } catch (err: unknown) {
      failToMenu(toMessage(err));
    }
  };

  const submit = (selectedIds: string[]) => {
    if (!action || action === PluginAction.List) return;
    if (selectedIds.length === 0) {
      failToMenu("Select at least one plugin.");
    } else if (action === PluginAction.Remove) {
      setPendingIds(selectedIds);
      setStep("confirm-remove");
    } else {
      void apply(action, selectedIds);
    }
  };

  const confirmRemoval = () => {
    setStep("removing");
    void apply(PluginAction.Remove, pendingIds);
  };

  return {
    instances,
    step,
    action,
    selectedInstance,
    plugins,
    pendingIds,
    error,
    success,
    chooseAction,
    selectInstance,
    submit,
    confirmRemoval,
    cancelRemoval: () => setStep("select-plugins"),
    returnToMenu: () => setStep("action"),
  };
}

export type PluginWizard = ReturnType<typeof usePluginWizard>;
