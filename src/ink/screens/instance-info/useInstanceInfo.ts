import { useState } from "react";
import { useApp, useInput } from "ink";
import { getInstanceMcpServers, listInstancePlugins, type Instance } from "@/config";
import { toMessage } from "@/errors";
import { useConfig } from "@/ink/hooks/useConfig";
import { detectTemplateMismatch, detectWrapperMismatch } from "@/ink/util/instance-diagnostics";
import { ACTION_VALUES, runInstanceAction, type Diagnostics } from "./actions";

export type InfoStep = "select" | "info" | "actions" | "executing" | "result";

export interface InfoData {
  pluginCount: number | null;
  enabledCount: number | null;
  mcpCount: number | null;
  mcpPluginCount: number | null;
  mcpCustomCount: number | null;
}

export interface ActionResult {
  message: string;
  type: "success" | "error";
}

const EMPTY_INFO: InfoData = {
  pluginCount: null,
  enabledCount: null,
  mcpCount: null,
  mcpPluginCount: null,
  mcpCustomCount: null,
};

const UNKNOWN_DIAGNOSTICS: Diagnostics = { providerName: null, templateStatus: "unknown", wrapperStatus: "unknown" };

function diagnose(instance: Instance): Diagnostics {
  const template = detectTemplateMismatch(instance);
  return {
    providerName: template.providerName,
    templateStatus: template.status,
    wrapperStatus: detectWrapperMismatch(instance).status,
  };
}

async function readInfo(configDir: string): Promise<InfoData> {
  try {
    const plugins = listInstancePlugins(configDir);
    const mcp = await getInstanceMcpServers(configDir);
    return {
      pluginCount: plugins.length,
      enabledCount: plugins.filter((p) => p.enabled).length,
      mcpPluginCount: Object.keys(mcp.fromPlugins).length,
      mcpCustomCount: Object.keys(mcp.fromSettings).length,
      mcpCount: Object.keys(mcp.all).length,
    };
  } catch {
    return EMPTY_INFO;
  }
}

function useInstanceSummary() {
  const [data, setData] = useState<InfoData>(EMPTY_INFO);
  const [diagnostics, setDiagnostics] = useState<Diagnostics>(UNKNOWN_DIAGNOSTICS);

  const load = async (instance: Instance) => {
    setDiagnostics(diagnose(instance));
    setData(await readInfo(instance.configDir));
  };

  return { data, diagnostics, load };
}

export function useInstanceInfo(onBack: () => void) {
  const { exit } = useApp();
  const { instances, syncTemplateEnv, regenerateWrapper, toggleSyncMode } = useConfig();
  const [step, setStep] = useState<InfoStep>("select");
  const [selected, setSelected] = useState<Instance | null>(null);
  const [actionResult, setActionResult] = useState<ActionResult | null>(null);
  const [executing, setExecuting] = useState(false);
  const summary = useInstanceSummary();

  const instance = selected ? (instances.find((i) => i.name === selected.name) ?? selected) : null;

  const showInfo = () => {
    if (instance) void summary.load(instance);
    setStep("info");
  };

  const goBack = () => {
    if (step === "info") {
      setStep("select");
      setSelected(null);
    } else if (step === "actions") setStep("info");
    else if (step === "result") showInfo();
    else onBack();
  };

  const advance = () => {
    if (step === "info") setStep("actions");
    else if (step === "result") showInfo();
  };

  useInput((input, key) => {
    if (executing) return;
    if (input === "q") exit();
    else if (key.escape) goBack();
    else if (key.return) advance();
  });

  const select = (name: string) => {
    const picked = instances.find((i) => i.name === name);
    if (!picked) return;
    setSelected(picked);
    setStep("info");
    void summary.load(picked);
  };

  const perform = async (value: string) => {
    if (executing) return;
    if (value === ACTION_VALUES.Back || !instance) {
      setStep("info");
      return;
    }
    setActionResult(null);
    setExecuting(true);
    setStep("executing");
    try {
      const operations = { syncTemplateEnv, regenerateWrapper, toggleSyncMode };
      setActionResult({ message: await runInstanceAction(value, instance, operations), type: "success" });
    } catch (err: unknown) {
      setActionResult({ message: toMessage(err), type: "error" });
    }
    setExecuting(false);
    setStep("result");
  };

  return {
    instances,
    instance,
    step,
    actionResult,
    data: summary.data,
    diagnostics: summary.diagnostics,
    select,
    perform: (value: string) => void perform(value),
  };
}
