import type { FC, ReactNode } from "react";
import { Box, Text } from "ink";

export const TreeRow: FC<{ label: string; last?: boolean; children: ReactNode }> = ({ label, last, children }) => (
  <Box gap={1}>
    <Text dimColor>{last ? "└─" : "├─"}</Text>
    <Text dimColor bold>
      {label}
    </Text>
    {children}
  </Box>
);
