import type { FC } from "react";
import { ScreenFrame } from "@/ink/components/ScreenFrame";
import { useFadeIn } from "@/ink/hooks/useAnimations";
import { FailedView, LoadingView, ResultView, UpdatingView } from "./update/UpdateViews";
import { useUpdateCheck } from "./update/useUpdateCheck";

export const UpdateScreen: FC<{ onBack: () => void }> = ({ onBack }) => {
  const fadeIn = useFadeIn();
  const check = useUpdateCheck(onBack);

  if (!fadeIn) return null;

  return (
    <ScreenFrame title="📦 Updates">
      {check.step === "loading" && <LoadingView />}
      {check.step === "check-failed" && <FailedView check={check} onBack={onBack} />}
      {check.step === "updating" && <UpdatingView check={check} />}
      {check.step === "result" && <ResultView check={check} onBack={onBack} />}
    </ScreenFrame>
  );
};
