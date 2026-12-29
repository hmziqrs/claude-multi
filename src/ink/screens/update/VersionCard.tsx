import type { FC } from "react";
import { Box, Text } from "ink";

interface VersionCardProps {
  label: string;
  current: string | null;
  latest?: string;
  hasUpdate?: boolean;
  failed?: boolean;
}

const VersionStatus: FC<Omit<VersionCardProps, "label">> = ({ current, latest, hasUpdate, failed }) => {
  if (failed) return <Text color="red">✗ Could not reach npm registry</Text>;
  if (hasUpdate) return <Text color="yellow">▲ Update available</Text>;
  if (!current) return null;
  if (latest === undefined) return <Text dimColor>claude update checks for and installs updates</Text>;
  return <Text color="green">✓ Up to date</Text>;
};

function currentColor({ failed, hasUpdate }: VersionCardProps): string {
  if (failed) return "red";
  return hasUpdate ? "yellow" : "green";
}

export const VersionCard: FC<VersionCardProps> = (props) => {
  const { label, current, latest, failed } = props;
  const missing = failed ? "check failed" : "not installed";
  return (
    <Box flexDirection="column" marginTop={1}>
      <Box>
        <Text bold>{label}</Text>
      </Box>
      <Box marginLeft={2}>
        <Text dimColor>Current: </Text>
        <Text color={currentColor(props)}>{current === null || current === "" ? missing : current}</Text>
      </Box>
      {latest !== undefined && (
        <Box marginLeft={2}>
          <Text dimColor>Latest: </Text>
          <Text bold>{latest || (failed ? "unreachable" : "unknown")}</Text>
        </Box>
      )}
      <Box marginLeft={2}>
        <VersionStatus {...props} />
      </Box>
    </Box>
  );
};
