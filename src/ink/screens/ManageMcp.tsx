import type { FC } from "react";
import { NoInstances, QuitHint, ScreenFrame } from "@/ink/components/ScreenFrame";
import { StatusBar } from "@/ink/components/StatusBar";
import { MCP_STEP_VIEWS } from "./mcp/McpSteps";
import { useMcpWizard } from "./mcp/useMcpWizard";

const TITLE = "⚙️ Manage MCP Servers";

export const ManageMcp: FC<{ onBack: () => void }> = ({ onBack }) => {
  const wizard = useMcpWizard(onBack);

  if (wizard.instances.length === 0) return <NoInstances title={TITLE} />;

  const StepView = MCP_STEP_VIEWS[wizard.step];
  return (
    <ScreenFrame title={TITLE}>
      {wizard.error && <StatusBar message={wizard.error} type="error" />}
      <StepView wizard={wizard} />
      {wizard.step !== "removing" && <QuitHint />}
    </ScreenFrame>
  );
};
