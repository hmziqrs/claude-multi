import type { FC } from "react";
import { NoInstances, QuitHint, ScreenFrame } from "@/ink/components/ScreenFrame";
import { StatusBar } from "@/ink/components/StatusBar";
import { PLUGIN_STEP_VIEWS } from "./plugins/PluginViews";
import { usePluginWizard } from "./plugins/usePluginWizard";

const TITLE = "🔌 Manage Plugins";

export const ManagePlugins: FC<{ onBack: () => void }> = ({ onBack }) => {
  const wizard = usePluginWizard(onBack);

  if (wizard.instances.length === 0) return <NoInstances title={TITLE} />;

  const StepView = PLUGIN_STEP_VIEWS[wizard.step];
  return (
    <ScreenFrame title={TITLE}>
      {wizard.error && <StatusBar message={wizard.error} type="error" />}
      <StepView wizard={wizard} />
      {wizard.step !== "removing" && <QuitHint />}
    </ScreenFrame>
  );
};
