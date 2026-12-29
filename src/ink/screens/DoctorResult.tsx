import type { FC } from "react";
import { Box, Text } from "ink";
import { BackHint, ScreenFrame } from "@/ink/components/ScreenFrame";
import { StatusBar } from "@/ink/components/StatusBar";
import { useNavigation } from "@/ink/hooks/useNavigation";
import { getClaudeMultiVersion } from "@/version";

export interface DoctorCounts {
  fixedCount: number;
  migratedCount: number;
}

const DoctorChanges: FC<DoctorCounts> = ({ fixedCount, migratedCount }) => (
  <>
    {fixedCount > 0 && (
      <>
        <StatusBar message={`Fixed ${fixedCount} wrapper(s) to use global Claude binary`} type="success" />
        <Box marginTop={1}>
          <Text dimColor>All instances now use the globally installed Claude binary.</Text>
        </Box>
      </>
    )}
    {migratedCount > 0 && (
      <Box marginTop={fixedCount > 0 ? 1 : 0}>
        <StatusBar message={`Migrated ${migratedCount} instance(s) to v${getClaudeMultiVersion()}`} type="success" />
      </Box>
    )}
  </>
);

export const DoctorResult: FC<DoctorCounts & { onBack: () => void }> = ({ fixedCount, migratedCount, onBack }) => {
  useNavigation(onBack);
  return (
    <ScreenFrame title="Doctor Fix">
      {fixedCount > 0 || migratedCount > 0 ? (
        <DoctorChanges fixedCount={fixedCount} migratedCount={migratedCount} />
      ) : (
        <StatusBar message="All wrappers already use the correct Claude version" type="info" />
      )}
      <BackHint />
    </ScreenFrame>
  );
};
