import type { FC } from "react";
import { Box, Text } from "ink";
import { useTypewriter } from "@/ink/hooks/useAnimations";

export const Goodbye: FC = () => {
  const msg = useTypewriter("👋 Goodbye!", 40);
  return (
    <Box paddingX={2} paddingY={1}>
      <Text dimColor>{msg}</Text>
    </Box>
  );
};
