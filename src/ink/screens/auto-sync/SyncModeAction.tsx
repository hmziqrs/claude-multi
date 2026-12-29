import type { FC } from "react";
import { Box, Text } from "ink";
import { Select } from "@inkjs/ui";
import { getSyncMode, syncModeLabel, type Instance } from "@/config";
import { SyncMode, availableSyncModeConversions } from "@/constants";
import { useFadeIn } from "@/ink/hooks/useAnimations";
import { SYNC_MODE_COLORS, SYNC_MODE_ICONS } from "@/ink/util/sync-mode-style";
import { buildSyncOptions } from "./options";

export const SyncModeAction: FC<{ selected: Instance; onAction: (value: string) => void }> = ({
  selected,
  onAction,
}) => {
  const showStatus = useFadeIn(50);
  const showOptions = useFadeIn(150);
  const currentMode = getSyncMode(selected);
  const options = buildSyncOptions(currentMode);

  return (
    <Box flexDirection="column" gap={1}>
      {showStatus && (
        <Box flexDirection="column" gap={0}>
          <Text>
            Sync mode for{" "}
            <Text bold color="cyan">
              {selected.name}
            </Text>{" "}
            is{" "}
            <Text bold color={SYNC_MODE_COLORS[currentMode]}>
              {SYNC_MODE_ICONS[currentMode]} {syncModeLabel(currentMode)}
            </Text>
          </Text>
          {currentMode !== SyncMode.FullManual && (
            <Text dimColor>
              Can convert to:{" "}
              {availableSyncModeConversions(currentMode)
                .map((m) => syncModeLabel(m))
                .join(", ")}
            </Text>
          )}
        </Box>
      )}
      {showOptions && options.length > 1 && (
        <>
          <Text>What would you like to do?</Text>
          <Select options={options} visibleOptionCount={options.length} onChange={onAction} />
        </>
      )}
    </Box>
  );
};
