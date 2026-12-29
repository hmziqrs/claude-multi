import type { FC, ReactNode } from "react";
import { Box, Text } from "ink";
import { Select, Spinner } from "@inkjs/ui";
import { StatusBar } from "@/ink/components/StatusBar";
import { TreeRow } from "@/ink/components/TreeRow";
import { useFadeIn } from "@/ink/hooks/useAnimations";
import { formatCreatedVersion } from "@/ink/util/format";
import { SYNC_MODE_COLORS } from "@/ink/util/sync-mode-style";
import { getSyncMode, syncModeLabel, type Instance } from "@/config";
import { LEGACY_INSTANCE_VERSION } from "@/migration";
import { buildActionOptions, type Diagnostics } from "./actions";
import type { ActionResult, InfoData, InfoStep } from "./useInstanceInfo";

interface Detail {
  label: string;
  value: string;
  color?: string;
}

const DetailRow: FC<Detail & { last: boolean; delay: number }> = ({ label, value, color, last, delay }) => {
  const visible = useFadeIn(delay);
  if (!visible) return null;
  return (
    <TreeRow label={`${label}:`} last={last}>
      <Text color={color}>{value}</Text>
    </TreeRow>
  );
};

function providerRow({ providerName, templateStatus }: Diagnostics) {
  if (providerName === null) return [];
  const color = templateStatus === "mismatch" ? "yellow" : undefined;
  return [{ label: "Provider", value: providerName, color, delay: 275 }];
}

function pluginRow({ pluginCount, enabledCount }: InfoData) {
  if (pluginCount === null) return [];
  return [{ label: "Plugins", value: `${pluginCount} installed, ${enabledCount} enabled`, delay: 300 }];
}

function mcpRow({ mcpCount, mcpPluginCount, mcpCustomCount }: InfoData) {
  if (mcpCount === null) return [];
  const value = `${mcpCount} total (${mcpPluginCount} from plugins, ${mcpCustomCount} custom)`;
  return [{ label: "MCP Servers", value, delay: 350 }];
}

function detailRows(instance: Instance, data: InfoData, diagnostics: Diagnostics) {
  const mode = getSyncMode(instance);
  const legacy = instance.createdWithVersion === LEGACY_INSTANCE_VERSION;
  return [
    { label: "Binary", value: instance.binaryPath, delay: 50 },
    { label: "Config", value: instance.configDir, delay: 100 },
    { label: "Created", value: new Date(instance.createdAt).toLocaleString(), delay: 150 },
    { label: "Sync mode", value: syncModeLabel(mode), color: SYNC_MODE_COLORS[mode], delay: 200 },
    {
      label: "Version",
      value: formatCreatedVersion(instance.createdWithVersion),
      color: legacy ? "yellow" : undefined,
      delay: 250,
    },
    ...providerRow(diagnostics),
    ...pluginRow(data),
    ...mcpRow(data),
  ];
}

const Heading: FC<{ name: string }> = ({ name }) => (
  <Box gap={1}>
    <Text color="cyan">●</Text>
    <Text bold color="cyan">
      {name}
    </Text>
  </Box>
);

const InstancePanel: FC<{ name: string; children: ReactNode }> = ({ name, children }) => (
  <Box flexDirection="column" gap={1}>
    <Heading name={name} />
    <Box marginTop={1}>{children}</Box>
  </Box>
);

export const InfoDetails: FC<{ instance: Instance; data: InfoData; diagnostics: Diagnostics }> = ({
  instance,
  data,
  diagnostics,
}) => {
  const rows = detailRows(instance, data, diagnostics);
  return (
    <Box flexDirection="column" gap={0}>
      <Heading name={instance.name} />
      <Box marginLeft={2} flexDirection="column">
        {rows.map((row, index) => (
          <DetailRow key={row.label} {...row} last={index === rows.length - 1} />
        ))}
      </Box>
    </Box>
  );
};

interface ActionPanelProps {
  instance: Instance;
  diagnostics: Diagnostics;
  onAction: (value: string) => void;
}

export const ActionPanel: FC<ActionPanelProps> = ({ instance, diagnostics, onAction }) => {
  const options = buildActionOptions(instance, diagnostics);
  return (
    <Box flexDirection="column" gap={1}>
      <Heading name={instance.name} />
      <Box marginTop={1}>
        <Text bold>Actions:</Text>
      </Box>
      <Select options={options} visibleOptionCount={options.length} onChange={onAction} />
    </Box>
  );
};

export const ExecutingPanel: FC<{ name: string }> = ({ name }) => (
  <InstancePanel name={name}>
    <Spinner label="Updating..." />
  </InstancePanel>
);

export const ResultPanel: FC<{ name: string; result: ActionResult }> = ({ name, result }) => (
  <InstancePanel name={name}>
    <StatusBar message={result.message} type={result.type} />
  </InstancePanel>
);

export const InfoFooter: FC<{ step: InfoStep }> = ({ step }) => (
  <Box marginTop={1}>
    {step === "info" && (
      <Box gap={2}>
        <Text dimColor>Enter for actions</Text>
        <Text dimColor>ESC to go back</Text>
        <Text dimColor>q quit</Text>
      </Box>
    )}
    {step === "actions" && <Text dimColor>↑↓ navigate │ Enter select │ ESC back │ q quit</Text>}
    {step === "result" && (
      <Box gap={2}>
        <Text dimColor>Enter/ESC to return</Text>
        <Text dimColor>q quit</Text>
      </Box>
    )}
    {step === "select" && <Text dimColor>ESC to go back │ q quit</Text>}
  </Box>
);
