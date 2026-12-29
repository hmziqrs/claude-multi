import type { FC } from "react";
import { Box, Text } from "ink";
import { useFadeIn, usePulse } from "@/ink/hooks/useAnimations";
import { TreeRow } from "@/ink/components/TreeRow";
import { formatCreatedVersion } from "@/ink/util/format";
import { SYNC_MODE_COLORS, SYNC_MODE_ICONS, SYNC_MODE_PULSES } from "@/ink/util/sync-mode-style";
import { getSyncMode, type Instance } from "@/config";

export const InstanceCard: FC<{ instance: Instance; index?: number }> = ({ instance, index = 0 }) => {
  const mode = getSyncMode(instance);
  const visible = useFadeIn(index * 60 + 50);
  const pulse = usePulse(SYNC_MODE_PULSES[mode], 800);

  if (!visible) return null;

  return (
    <Box flexDirection="column" marginTop={0} marginBottom={0}>
      <Box gap={1}>
        <Text color={SYNC_MODE_COLORS[mode]}>{pulse}</Text>
        <Text bold>{instance.name}</Text>
        <Text dimColor>
          {SYNC_MODE_ICONS[mode]} {mode}
        </Text>
      </Box>
      <Box marginLeft={2} flexDirection="column">
        <TreeRow label="bin">
          <Text dimColor>{instance.binaryPath}</Text>
        </TreeRow>
        <TreeRow label="cfg">
          <Text dimColor>{instance.configDir}</Text>
        </TreeRow>
        <TreeRow label="ver" last>
          <Text dimColor>{formatCreatedVersion(instance.createdWithVersion)}</Text>
        </TreeRow>
      </Box>
    </Box>
  );
};
