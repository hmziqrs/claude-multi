import { useState, type FC } from "react";
import { Box, Text } from "ink";
import { Select } from "@inkjs/ui";
import { NoInstances, QuitHint, ScreenFrame } from "@/ink/components/ScreenFrame";
import { StatusBar } from "@/ink/components/StatusBar";
import { useConfig } from "@/ink/hooks/useConfig";
import { useMessage } from "@/ink/hooks/useMessage";
import { useNavigation } from "@/ink/hooks/useNavigation";
import { SYNC_MODE_ICONS } from "@/ink/util/sync-mode-style";
import { getSyncMode, syncModeLabel, type Instance } from "@/config";
import { SyncMode } from "@/constants";
import { toMessage } from "@/errors";
import { CANCEL, applySyncChoice } from "./auto-sync/options";
import { SyncModeAction } from "./auto-sync/SyncModeAction";

const TITLE = "🔄 Sync Mode";

type Step = "select" | "action" | "syncing" | "done";

function useSyncModeFlow(onBack: () => void) {
  const { instances, toggleSyncMode } = useConfig();
  const [step, setStep] = useState<Step>("select");
  const [selected, setSelected] = useState<Instance | null>(null);
  const [newMode, setNewMode] = useState<SyncMode>(SyncMode.Auto);
  const { error, setError } = useMessage();

  const backToSelect = () => {
    setStep("select");
    setSelected(null);
  };

  useNavigation(() => {
    if (step === "action") backToSelect();
    else onBack();
  });

  const select = (name: string) => {
    const instance = instances.find((i) => i.name === name);
    if (!instance) return;
    setSelected(instance);
    setStep("action");
  };

  const apply = async (value: string) => {
    if (value === CANCEL || !selected) {
      backToSelect();
      return;
    }
    setStep("syncing");
    try {
      setNewMode(await applySyncChoice(value, selected, toggleSyncMode));
      setStep("done");
    } catch (err: unknown) {
      setError(toMessage(err));
      setStep("select");
    }
  };

  return { instances, step, selected, newMode, error, select, apply: (value: string) => void apply(value) };
}

const InstancePicker: FC<{ instances: Instance[]; onSelect: (name: string) => void }> = ({ instances, onSelect }) => {
  const options = instances.map((i) => {
    const mode = getSyncMode(i);
    return { label: `${i.name} (${SYNC_MODE_ICONS[mode]} ${syncModeLabel(mode)})`, value: i.name };
  });
  return (
    <Box flexDirection="column" gap={1}>
      <Text>Select an instance:</Text>
      <Select options={options} visibleOptionCount={options.length} onChange={onSelect} />
    </Box>
  );
};

export const ToggleAutoSync: FC<{ onBack: () => void }> = ({ onBack }) => {
  const { instances, step, selected, newMode, error, select, apply } = useSyncModeFlow(onBack);

  if (instances.length === 0) return <NoInstances title={TITLE} />;

  return (
    <ScreenFrame title={TITLE}>
      {error && <StatusBar message={error} type="error" />}
      {step === "select" && <InstancePicker instances={instances} onSelect={select} />}
      {step === "action" && selected && <SyncModeAction selected={selected} onAction={apply} />}
      {step === "syncing" && <Text dimColor>Converting sync mode…</Text>}
      {step === "done" && selected && (
        <StatusBar
          message={`Sync mode set to ${SYNC_MODE_ICONS[newMode]} ${syncModeLabel(newMode)} for '${selected.name}'`}
          type="success"
        />
      )}
      <QuitHint />
    </ScreenFrame>
  );
};
