import type { FC } from "react";
import { NoInstances, ScreenFrame } from "@/ink/components/ScreenFrame";
import { InstanceSelectMenu } from "@/ink/components/InstanceSelectMenu";
import { ActionPanel, ExecutingPanel, InfoDetails, InfoFooter, ResultPanel } from "./instance-info/InfoViews";
import { useInstanceInfo } from "./instance-info/useInstanceInfo";

const TITLE = "ℹ️ Instance Details";

const InfoBody: FC<{ view: ReturnType<typeof useInstanceInfo> }> = ({ view }) => {
  const { step, instance, data, diagnostics, actionResult } = view;
  if (step === "select") return <InstanceSelectMenu instances={view.instances} onSelect={view.select} />;
  if (!instance) return null;
  if (step === "info") return <InfoDetails instance={instance} data={data} diagnostics={diagnostics} />;
  if (step === "actions") {
    return <ActionPanel instance={instance} diagnostics={diagnostics} onAction={view.perform} />;
  }
  if (step === "executing") return <ExecutingPanel name={instance.name} />;
  return actionResult ? <ResultPanel name={instance.name} result={actionResult} /> : null;
};

export const ShowInstanceInfo: FC<{ onBack: () => void }> = ({ onBack }) => {
  const view = useInstanceInfo(onBack);

  if (view.instances.length === 0) return <NoInstances title={TITLE} />;

  return (
    <ScreenFrame title={TITLE}>
      <InfoBody view={view} />
      <InfoFooter step={view.step} />
    </ScreenFrame>
  );
};
