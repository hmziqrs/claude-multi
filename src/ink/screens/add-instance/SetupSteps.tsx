import type { FC } from "react";
import { Box, Text } from "ink";
import { ConfirmInput, MultiSelect, Select } from "@inkjs/ui";
import { CopyOption, SyncMode } from "@/constants";
import { formatPluginLabel } from "@/ink/util/format";
import { getDefaultBinaryPath } from "@/wrapper";
import { instanceConfigDir } from "./create";
import type { AddWizard } from "./useAddWizard";

const COPY_OPTIONS = [
  { label: "Nothing: start fresh", value: CopyOption.None },
  { label: "Only settings.json", value: CopyOption.Settings },
  { label: "Select plugins to install", value: CopyOption.SelectPlugins },
  { label: "All files (settings, CLAUDE.md, plugins, etc.)", value: CopyOption.All },
];

const SYNC_MODE_OPTIONS = [
  { label: "Auto-sync: symlink entire plugins/skills dirs (instant sync)", value: SyncMode.Auto },
  { label: "Half-manual: symlink individual items (new installs stay isolated)", value: SyncMode.HalfManual },
  { label: "Full-manual: copy everything (completely independent)", value: SyncMode.FullManual },
];

export const PathsConfirmStep: FC<{ wizard: AddWizard }> = ({ wizard }) => (
  <Box flexDirection="column" gap={1}>
    <Text>Use default paths?</Text>
    <Text dimColor>Config: {instanceConfigDir(wizard.state.name)}</Text>
    <Text dimColor>Binary: {getDefaultBinaryPath(wizard.state.name)}</Text>
    <ConfirmInput onConfirm={wizard.confirmPaths} onCancel={wizard.confirmPaths} />
  </Box>
);

export const CopyOptionsStep: FC<{ wizard: AddWizard }> = ({ wizard }) => {
  if (!wizard.hasDefaultConfig) {
    return (
      <Box flexDirection="column" gap={1}>
        <Text dimColor>No default Claude config found. Starting fresh.</Text>
        <ConfirmInput onConfirm={wizard.startFresh} onCancel={wizard.onBack} />
      </Box>
    );
  }
  return (
    <Box flexDirection="column" gap={1}>
      <Text>Found existing Claude config at ~/.claude</Text>
      <Text>What to copy?</Text>
      <Select options={COPY_OPTIONS} visibleOptionCount={COPY_OPTIONS.length} onChange={wizard.selectCopyOption} />
    </Box>
  );
};

export const SelectPluginsStep: FC<{ wizard: AddWizard }> = ({ wizard }) => {
  const options = wizard.defaultPlugins.map((p) => ({
    label: formatPluginLabel(p, { showCategory: true }),
    value: p.id,
  }));
  return (
    <Box flexDirection="column" gap={1}>
      <Text>Select plugins to install:</Text>
      <Text dimColor>{wizard.defaultPlugins.length} available · space to toggle · enter to confirm</Text>
      <MultiSelect
        options={options}
        visibleOptionCount={Math.min(options.length, 10)}
        onSubmit={wizard.submitPlugins}
      />
    </Box>
  );
};

export const SyncModeStep: FC<{ wizard: AddWizard }> = ({ wizard }) => (
  <Box flexDirection="column" gap={1}>
    <Text>Choose how to sync plugins and skills:</Text>
    <Text dimColor>Controls how ~/.claude content is shared with this instance</Text>
    <Select
      options={SYNC_MODE_OPTIONS}
      visibleOptionCount={SYNC_MODE_OPTIONS.length}
      onChange={(value) => wizard.selectSyncMode(value as SyncMode)}
    />
  </Box>
);
