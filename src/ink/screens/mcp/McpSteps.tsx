import type { FC, ReactNode } from "react";
import { Box, Text } from "ink";
import { ConfirmInput, Select, TextInput } from "@inkjs/ui";
import { InstanceSelectMenu } from "@/ink/components/InstanceSelectMenu";
import { StatusBar } from "@/ink/components/StatusBar";
import { McpAction } from "@/constants";
import { McpSourceDetails } from "./McpSourceDetails";
import type { McpStep, McpWizard } from "./useMcpWizard";

const ACTION_OPTIONS = [
  { label: "📋 List MCP servers with sources", value: McpAction.List },
  { label: "🔍 Verify MCP configuration", value: McpAction.Verify },
  { label: "📋 Copy between instances", value: McpAction.Copy },
  { label: "➕ Add custom MCP server", value: "add" },
  { label: "➖ Remove custom MCP server", value: "remove-custom" },
  { label: "Cancel", value: "cancel" },
];

type StepView = FC<{ wizard: McpWizard }>;

const Prompted: FC<{ prompt: string; children: ReactNode }> = ({ prompt, children }) => (
  <Box flexDirection="column" gap={1}>
    <Text>{prompt}</Text>
    {children}
  </Box>
);

const ActionStep: StepView = ({ wizard }) => (
  <Prompted prompt="What would you like to do?">
    <Select options={ACTION_OPTIONS} visibleOptionCount={ACTION_OPTIONS.length} onChange={wizard.chooseAction} />
  </Prompted>
);

const SelectStep: StepView = ({ wizard }) => (
  <InstanceSelectMenu instances={wizard.instances} onSelect={wizard.selectInstance} />
);

const DetailsStep: StepView = ({ wizard }) => <McpSourceDetails sources={wizard.mcpSources} action={wizard.action} />;

const SourceStep: StepView = ({ wizard }) => (
  <InstanceSelectMenu instances={wizard.instances} label="Source instance:" onSelect={wizard.selectSource} />
);

const TargetStep: StepView = ({ wizard }) => {
  if (!wizard.sourceInstance) return null;
  const targets = wizard.instances.filter((i) => i.name !== wizard.sourceInstance);
  return (
    <Prompted prompt="Target instance:">
      <Select
        options={targets.map((i) => ({ label: i.name, value: i.name }))}
        visibleOptionCount={wizard.instances.length - 1}
        onChange={wizard.copyTo}
      />
    </Prompted>
  );
};

const CopyingStep: StepView = () => <Text dimColor>Copying…</Text>;

const AddNameStep: StepView = ({ wizard }) => (
  <Box flexDirection="column" gap={1}>
    <Text>Enter MCP server name for '{wizard.selectedInstance}':</Text>
    <TextInput placeholder="my-server" onSubmit={wizard.submitName} />
  </Box>
);

const AddConfigStep: StepView = ({ wizard }) => (
  <Box flexDirection="column" gap={1}>
    <Text>Enter JSON config for '{wizard.customName}':</Text>
    <Text dimColor>Example: {'{ "type": "stdio", "command": "npx", "args": ["-y", "my-server"] }'}</Text>
    <TextInput placeholder='{"type":"stdio","command":"npx","args":["-y","pkg"]}' onSubmit={wizard.submitConfig} />
  </Box>
);

const RemoveStep: StepView = ({ wizard }) => (
  <Prompted prompt="Select a custom MCP server to remove:">
    <Select
      options={wizard.mcpSources.map((s) => ({ label: s.name, value: s.name }))}
      visibleOptionCount={Math.min(wizard.mcpSources.length, 10)}
      onChange={wizard.askToRemove}
    />
  </Prompted>
);

const ConfirmRemoveStep: StepView = ({ wizard }) => (
  <Box flexDirection="column" gap={1}>
    <Text bold color="red">
      Remove MCP server '{wizard.pendingServer}' from '{wizard.selectedInstance}'?
    </Text>
    <ConfirmInput defaultChoice="cancel" onConfirm={wizard.confirmRemoval} onCancel={wizard.cancelRemoval} />
  </Box>
);

const RemovingStep: StepView = () => <Text dimColor>Removing…</Text>;

const DoneStep: StepView = ({ wizard }) =>
  wizard.success ? <StatusBar message={wizard.success} type="success" /> : null;

export const MCP_STEP_VIEWS: Record<McpStep, StepView> = {
  action: ActionStep,
  select: SelectStep,
  details: DetailsStep,
  "select-source": SourceStep,
  "select-target": TargetStep,
  copying: CopyingStep,
  "add-name": AddNameStep,
  "add-config": AddConfigStep,
  "remove-select": RemoveStep,
  "confirm-remove": ConfirmRemoveStep,
  removing: RemovingStep,
  done: DoneStep,
};
