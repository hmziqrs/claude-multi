import { useState } from "react";
import { isHalfManualSync, isPluginsSymlinked, type PluginInfo } from "@/config";
import { PluginAction } from "@/constants";
import { toMessage } from "@/errors";
import { useConfig } from "@/ink/hooks/useConfig";
import { useMessage } from "@/ink/hooks/useMessage";
import { useNavigation } from "@/ink/hooks/useNavigation";
import { applyPluginChange, loadPlugins, type MenuAction } from "./actions";

export type PluginStep = "action" | "select-instance" | "select-plugins" | "symlink-warning" | "plugin-list" | "done";

const STEPS_UNDER_MENU: PluginStep[] = ["select-instance", "select-plugins", "plugin-list", "symlink-warning"];

export function usePluginWizard(onBack: () => void) {
  const { instances, reload } = useConfig();
  const [step, setStep] = useState<PluginStep>("action");
  const [action, setAction] = useState<MenuAction | null>(null);
  const [selectedInstance, setSelectedInstance] = useState<string | null>(null);
  const [plugins, setPlugins] = useState<PluginInfo[]>([]);
  const { error, setError, success, setSuccess } = useMessage();

  useNavigation(() => {
    if (STEPS_UNDER_MENU.includes(step)) setStep("action");
    else onBack();
  });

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

  const submit = async (selectedIds: string[]) => {
    if (!selectedInstance || !action || action === PluginAction.List) return;
    const instance = findInstance(selectedInstance);
    if (!instance) return;
    if (selectedIds.length === 0) {
      failToMenu("Select at least one plugin.");
      return;
    }
    try {
      const change = { configDir: instance.configDir, instanceName: selectedInstance, selectedIds, plugins };
      setSuccess(await applyPluginChange(action, change));
      await reload();
      setStep("done");
    } catch (err: unknown) {
      failToMenu(toMessage(err));
    }
  };

  return {
    instances,
    step,
    action,
    selectedInstance,
    plugins,
    error,
    success,
    chooseAction,
    selectInstance,
    submit: (selectedIds: string[]) => void submit(selectedIds),
    returnToMenu: () => setStep("action"),
  };
}

export type PluginWizard = ReturnType<typeof usePluginWizard>;
