import type { FC } from "react";
import { Box, Text } from "ink";
import { StatusBar } from "@/ink/components/StatusBar";
import { TreeRow } from "@/ink/components/TreeRow";
import { useFadeIn } from "@/ink/hooks/useAnimations";
import type { CreatedPaths } from "./state";
import type { AddWizard } from "./useAddWizard";

const AddResult: FC<CreatedPaths & { name: string }> = ({ name, binaryPath, configDir }) => {
  const showStatus = useFadeIn(50);
  const showPaths = useFadeIn(200);
  return (
    <Box flexDirection="column" gap={1}>
      {showStatus && <StatusBar message={`Instance '${name}' created successfully!`} type="success" />}
      {showPaths && (
        <Box marginLeft={2} flexDirection="column">
          <TreeRow label="Binary:">
            <Text>{binaryPath}</Text>
          </TreeRow>
          <TreeRow label="Config:" last>
            <Text>{configDir}</Text>
          </TreeRow>
        </Box>
      )}
    </Box>
  );
};

export const CreatingStep: FC = () => <Text dimColor>Creating instance…</Text>;

export const DoneStep: FC<{ wizard: AddWizard }> = ({ wizard }) => {
  const { name, result } = wizard.state;
  return result ? <AddResult name={name} {...result} /> : null;
};
