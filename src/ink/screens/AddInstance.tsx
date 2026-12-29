import type { FC } from "react";
import { Box, Text } from "ink";
import { ScreenFrame } from "@/ink/components/ScreenFrame";
import { StatusBar } from "@/ink/components/StatusBar";
import { StepIndicator } from "@/ink/components/StepIndicator";
import { useInkOutput } from "@/ink/hooks/useInkOutput";
import { NameStep, ProviderApiKeyStep, ProviderRegionStep, ProviderSelectStep } from "./add-instance/ProviderSteps";
import { CreatingStep, DoneStep } from "./add-instance/ResultSteps";
import { CopyOptionsStep, PathsConfirmStep, SelectPluginsStep, SyncModeStep } from "./add-instance/SetupSteps";
import { STEP_TITLES, Step, getVisibleStepCount, stepNumber } from "./add-instance/steps";
import { useAddWizard, type AddWizard } from "./add-instance/useAddWizard";

const STEP_VIEWS: Record<Step, FC<{ wizard: AddWizard }>> = {
  [Step.Name]: NameStep,
  [Step.ProviderSelect]: ProviderSelectStep,
  [Step.ProviderRegion]: ProviderRegionStep,
  [Step.ProviderApiKey]: ProviderApiKeyStep,
  [Step.PathsConfirm]: PathsConfirmStep,
  [Step.CopyOptions]: CopyOptionsStep,
  [Step.SelectPlugins]: SelectPluginsStep,
  [Step.Autosync]: SyncModeStep,
  [Step.Creating]: CreatingStep,
  [Step.Done]: DoneStep,
};

export const AddInstance: FC<{ onBack: () => void; initialName?: string }> = ({ onBack, initialName }) => {
  useInkOutput();
  const wizard = useAddWizard(onBack, initialName);
  const { state } = wizard;
  const StepView = STEP_VIEWS[state.step];

  return (
    <ScreenFrame title="➕ Add New Instance">
      <StepIndicator
        current={stepNumber(state.step, state)}
        total={getVisibleStepCount(state)}
        label={STEP_TITLES[state.step]}
      />
      {state.error && <StatusBar message={state.error} type="error" />}
      <StepView wizard={wizard} />
      <Box marginTop={1}>
        <Text dimColor>Shift+← back │ Shift+→ next │ ESC back │ q quit</Text>
      </Box>
    </ScreenFrame>
  );
};
