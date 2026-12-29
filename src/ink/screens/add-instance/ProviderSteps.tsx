import type { FC } from "react";
import { Box, Text } from "ink";
import { PasswordInput, Select, TextInput } from "@inkjs/ui";
import { CopyOption } from "@/constants";
import { getApiKeyPlaceholder, getAvailableProviders, getProviderRegions } from "@/templates";
import type { AddWizard } from "./useAddWizard";

const VISIBLE_PROVIDERS = 6;

const Warning: FC<{ text: string }> = ({ text }) => (
  <Box borderStyle="round" borderColor="yellow" paddingX={1}>
    <Text bold color="yellow">
      {text}
    </Text>
  </Box>
);

export const NameStep: FC<{ wizard: AddWizard }> = ({ wizard }) => (
  <Box flexDirection="column" gap={1}>
    <Text>Instance name:</Text>
    <Text dimColor>Letters, numbers, hyphens, underscores only</Text>
    <TextInput placeholder="my-instance" defaultValue={wizard.state.name} onSubmit={wizard.submitName} />
  </Box>
);

export const ProviderSelectStep: FC<{ wizard: AddWizard }> = ({ wizard }) => {
  const options = [
    ...getAvailableProviders().map((p) => ({ label: `${p.displayName}: ${p.description}`, value: p.name })),
    { label: "None / Custom", value: CopyOption.None },
  ];
  return (
    <Box flexDirection="column" gap={1}>
      <Text>Select a provider:</Text>
      {options.length > VISIBLE_PROVIDERS && <Text dimColor>Use ↑↓ to scroll ({options.length} options)</Text>}
      <Select
        options={options}
        visibleOptionCount={Math.min(options.length, VISIBLE_PROVIDERS)}
        onChange={wizard.selectProvider}
      />
    </Box>
  );
};

export const ProviderRegionStep: FC<{ wizard: AddWizard }> = ({ wizard }) => {
  const { selectedProvider } = wizard.state;
  const regions = selectedProvider === null ? undefined : getProviderRegions(selectedProvider);
  const options = Object.entries(regions ?? {}).map(([key, region]) => ({
    label: `${region.label}: ${region.baseUrl}`,
    value: key,
  }));
  return (
    <Box flexDirection="column" gap={1}>
      <Text>Select your subscription region:</Text>
      {wizard.providerWarning && <Warning text={`⚠ ${wizard.providerWarning}`} />}
      <Warning text="Check your account console to confirm the correct region for your subscription." />
      <Select options={options} visibleOptionCount={3} onChange={wizard.selectRegion} />
    </Box>
  );
};

export const ProviderApiKeyStep: FC<{ wizard: AddWizard }> = ({ wizard }) => {
  const { selectedProvider } = wizard.state;
  return (
    <Box flexDirection="column" gap={1}>
      {wizard.providerWarning && <Warning text={`⚠ ${wizard.providerWarning}`} />}
      <Text>Enter {selectedProvider} API key:</Text>
      <PasswordInput
        placeholder={selectedProvider === null ? "sk-..." : getApiKeyPlaceholder(selectedProvider)}
        onSubmit={wizard.submitApiKey}
      />
    </Box>
  );
};
