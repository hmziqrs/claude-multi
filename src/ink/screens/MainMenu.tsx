import type { FC } from "react";
import { Box, Text } from "ink";
import { Select } from "@inkjs/ui";
import { Footer } from "@/ink/components/Footer";
import { ScreenFrame } from "@/ink/components/ScreenFrame";
import { WarningBanner } from "@/ink/components/WarningBanner";
import { useFadeIn } from "@/ink/hooks/useAnimations";
import { buildMenuOptions, summarizeIssues, type MenuChoice } from "@/ink/menu";
import type { Instance } from "@/config";
import type { HealthIssue } from "@/health";

const InstanceLine: FC<{ instances: Instance[] }> = ({ instances }) => {
  const visible = useFadeIn(100);
  if (!visible || instances.length === 0) return null;
  return (
    <Box marginBottom={1}>
      <Text dimColor>
        {instances.length} instance(s): {instances.map((i) => i.name).join(", ")}
      </Text>
    </Box>
  );
};

interface MainMenuProps {
  instances: Instance[];
  issues: HealthIssue[];
  instanceMigrationsPending: boolean;
  onChoose: (choice: MenuChoice) => void;
}

export const MainMenu: FC<MainMenuProps> = ({ instances, issues, instanceMigrationsPending, onChoose }) => {
  const summary = summarizeIssues(issues);
  const options = buildMenuOptions({
    instanceCount: instances.length,
    hasVersionIssues: summary.hasVersionIssues,
    instanceMigrationsPending,
  });

  return (
    <ScreenFrame title="🤖 Claude Multi" subtitle="Interactive Mode">
      <WarningBanner {...summary} />
      <InstanceLine instances={instances} />
      <Select
        options={options}
        visibleOptionCount={options.length}
        onChange={(value) => onChoose(value as MenuChoice)}
      />
      <Footer showHealthHint={issues.length > 0} />
    </ScreenFrame>
  );
};
