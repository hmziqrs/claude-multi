import type { FC } from "react";
import { Box, Text } from "ink";
import { ConfirmInput, MultiSelect, Select } from "@inkjs/ui";
import { InstanceSelectMenu } from "@/ink/components/InstanceSelectMenu";
import { StatusBar } from "@/ink/components/StatusBar";
import { useFadeIn } from "@/ink/hooks/useAnimations";
import { formatPluginLabel } from "@/ink/util/format";
import type { PluginInfo } from "@/config";
import { PluginAction, PluginCategory } from "@/constants";
import { PICKER_COPY, pickablePlugins } from "./actions";
import type { PluginStep, PluginWizard } from "./usePluginWizard";

const ACTION_OPTIONS = [
  { label: "📥 Install plugins from default", value: PluginAction.Install },
  { label: "🗑️  Remove installed plugins", value: PluginAction.Remove },
  { label: "✅ Enable plugins", value: PluginAction.Enable },
  { label: "❌ Disable plugins", value: PluginAction.Disable },
  { label: "📋 List installed plugins", value: PluginAction.List },
  { label: "Cancel", value: "cancel" },
];

type StepView = FC<{ wizard: PluginWizard }>;

const PluginRow: FC<{ plugin: PluginInfo; index: number }> = ({ plugin, index }) => {
  const visible = useFadeIn(index * 40 + 50);
  if (!visible) return null;
  return (
    <Box gap={1} marginLeft={2}>
      <Text color={plugin.enabled ? "green" : "red"}>{plugin.enabled ? "✓" : "✗"}</Text>
      <Text bold={plugin.enabled}>{plugin.name}</Text>
      {plugin.hasMcp && (
        <Text color="cyan" dimColor>
          (MCP)
        </Text>
      )}
      {plugin.category === PluginCategory.External && <Text dimColor>[ext]</Text>}
    </Box>
  );
};

const ActionStep: StepView = ({ wizard }) => (
  <Box flexDirection="column" gap={1}>
    <Text>What would you like to do?</Text>
    <Select options={ACTION_OPTIONS} visibleOptionCount={ACTION_OPTIONS.length} onChange={wizard.chooseAction} />
  </Box>
);

const SelectInstanceStep: StepView = ({ wizard }) => (
  <InstanceSelectMenu instances={wizard.instances} onSelect={wizard.selectInstance} />
);

const SymlinkWarningStep: StepView = ({ wizard }) => (
  <Box flexDirection="column" gap={1}>
    <StatusBar message={`Instance '${wizard.selectedInstance}' has symlinked plugins (sync mode).`} type="error" />
    <Text dimColor>Switch to full-manual mode first to manage plugins individually.</Text>
    <Text dimColor>Use "🔄 Sync mode" from the main menu.</Text>
    <Box marginTop={1}>
      <ConfirmInput onConfirm={wizard.returnToMenu} onCancel={wizard.returnToMenu} />
    </Box>
  </Box>
);

const PickerStep: StepView = ({ wizard }) => {
  const { action } = wizard;
  if (!action || action === PluginAction.List) return null;
  const showCategory = action === PluginAction.Install || action === PluginAction.Remove;
  const options = pickablePlugins(action, wizard.plugins).map((p) => ({
    label: formatPluginLabel(p, { showCategory }),
    value: p.id,
  }));
  return (
    <Box flexDirection="column" gap={1}>
      {options.length === 0 ? (
        <Text dimColor>{PICKER_COPY[action].empty}</Text>
      ) : (
        <>
          <Text>{PICKER_COPY[action].prompt}</Text>
          <Text dimColor>space to toggle · enter to confirm</Text>
          <MultiSelect options={options} visibleOptionCount={Math.min(options.length, 10)} onSubmit={wizard.submit} />
        </>
      )}
    </Box>
  );
};

const ConfirmRemoveStep: StepView = ({ wizard }) => (
  <Box flexDirection="column" gap={1}>
    <Text bold color="red">
      Remove {wizard.pendingIds.length} plugin(s) from '{wizard.selectedInstance}'?
    </Text>
    <Box flexDirection="column" marginLeft={2}>
      {wizard.pendingIds.map((id) => (
        <Text key={id}>{id}</Text>
      ))}
    </Box>
    <ConfirmInput defaultChoice="cancel" onConfirm={wizard.confirmRemoval} onCancel={wizard.cancelRemoval} />
  </Box>
);

const RemovingStep: StepView = () => <Text dimColor>Removing…</Text>;

const PluginListStep: StepView = ({ wizard }) => (
  <Box flexDirection="column" gap={1}>
    <Text bold>
      {wizard.plugins.length} plugin(s) installed in '{wizard.selectedInstance}':
    </Text>
    {wizard.plugins.map((p, i) => (
      <PluginRow key={p.id} plugin={p} index={i} />
    ))}
  </Box>
);

const PluginSuccess: FC<{ message: string }> = ({ message }) => {
  const visible = useFadeIn(100);
  if (!visible) return null;
  return <StatusBar message={message} type="success" />;
};

const DoneStep: StepView = ({ wizard }) => (wizard.success ? <PluginSuccess message={wizard.success} /> : null);

export const PLUGIN_STEP_VIEWS: Record<PluginStep, StepView> = {
  action: ActionStep,
  "select-instance": SelectInstanceStep,
  "select-plugins": PickerStep,
  "confirm-remove": ConfirmRemoveStep,
  removing: RemovingStep,
  "symlink-warning": SymlinkWarningStep,
  "plugin-list": PluginListStep,
  done: DoneStep,
};
