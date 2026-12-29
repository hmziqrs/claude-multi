import type { FC, ReactNode } from "react";
import { Box, Text } from "ink";
import { Header } from "@/ink/components/Header";

export const ScreenFrame: FC<{ title: string; subtitle?: string; children: ReactNode }> = ({
  title,
  subtitle,
  children,
}) => (
  <Box flexDirection="column" width="100" paddingX={2} paddingY={1}>
    <Header title={title} subtitle={subtitle} />
    {children}
  </Box>
);

export const BackHint: FC = () => (
  <Box marginTop={1}>
    <Text dimColor>ESC to go back</Text>
  </Box>
);

export const QuitHint: FC = () => (
  <Box marginTop={1}>
    <Text dimColor>ESC back │ q quit</Text>
  </Box>
);

export const NoInstances: FC<{ title: string }> = ({ title }) => (
  <ScreenFrame title={title}>
    <Text color="yellow">No instances found.</Text>
    <BackHint />
  </ScreenFrame>
);
