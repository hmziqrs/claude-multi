import { useState, type FC } from "react";
import { Box, Text } from "ink";
import { Select, ConfirmInput } from "@inkjs/ui";
import { NoInstances, QuitHint, ScreenFrame } from "@/ink/components/ScreenFrame";
import { StatusBar } from "@/ink/components/StatusBar";
import { TreeRow } from "@/ink/components/TreeRow";
import { useNavigation } from "@/ink/hooks/useNavigation";
import { useConfig } from "@/ink/hooks/useConfig";
import { useFadeIn } from "@/ink/hooks/useAnimations";
import { removeInstance, type Instance } from "@/config";
import { toMessage } from "@/errors";
import { removeWrapper } from "@/wrapper";

const TITLE = "🗑️ Remove Instance";

type Step = "select" | "confirm" | "removing" | "done";

interface RemoveConfirmProps {
  selected: Instance;
  onConfirm: () => void;
  onCancel: () => void;
}

const RemoveConfirm: FC<RemoveConfirmProps> = ({ selected, onConfirm, onCancel }) => {
  const showWarning = useFadeIn(50);
  const showDetails = useFadeIn(120);
  const showConfirm = useFadeIn(250);

  return (
    <Box flexDirection="column" gap={1}>
      {showWarning && (
        <Box gap={1}>
          <Text bold color="red">
            ⚠ About to remove
          </Text>
          <Text bold color="red">
            '{selected.name}'
          </Text>
        </Box>
      )}
      {showDetails && (
        <>
          <Box marginLeft={2} flexDirection="column">
            <TreeRow label="Binary:">
              <Text dimColor>{selected.binaryPath}</Text>
            </TreeRow>
            <TreeRow label="Config:" last>
              <Text dimColor>{selected.configDir}</Text>
            </TreeRow>
          </Box>
          <Text dimColor>Config directory will NOT be deleted automatically.</Text>
        </>
      )}
      {showConfirm && (
        <>
          <Text>Confirm removal?</Text>
          <ConfirmInput defaultChoice="cancel" onConfirm={onConfirm} onCancel={onCancel} />
        </>
      )}
    </Box>
  );
};

function useRemoveFlow(onBack: () => void) {
  const { instances, reload } = useConfig();
  const [step, setStep] = useState<Step>("select");
  const [selected, setSelected] = useState<Instance | null>(null);
  const [error, setError] = useState("");

  const cancel = () => {
    setStep("select");
    setSelected(null);
  };

  useNavigation(
    () => {
      if (step === "confirm") cancel();
      else onBack();
    },
    { isActive: step !== "removing" },
  );

  const select = (name: string) => {
    const instance = instances.find((i) => i.name === name);
    if (!instance) return;
    setSelected(instance);
    setStep("confirm");
  };

  const remove = async () => {
    if (!selected) return;
    setStep("removing");
    try {
      const removed = await removeInstance(selected.name);
      if (removed) removeWrapper(removed.binaryPath);
      await reload();
      setStep("done");
    } catch (err: unknown) {
      setError(toMessage(err));
      await reload();
      setStep("select");
    }
  };

  return { instances, step, selected, error, select, cancel, remove: () => void remove() };
}

export const RemoveInstance: FC<{ onBack: () => void }> = ({ onBack }) => {
  const { instances, step, selected, error, select, cancel, remove } = useRemoveFlow(onBack);

  if (instances.length === 0 && step !== "done") return <NoInstances title={TITLE} />;

  const options = instances.map((i) => ({ label: `${i.name} (${i.configDir})`, value: i.name }));

  return (
    <ScreenFrame title={TITLE}>
      {error && <StatusBar message={error} type="error" />}
      {step === "select" && (
        <Box flexDirection="column" gap={1}>
          <Text>Select an instance to remove:</Text>
          <Select options={options} visibleOptionCount={options.length} onChange={select} />
        </Box>
      )}
      {step === "confirm" && selected && <RemoveConfirm selected={selected} onConfirm={remove} onCancel={cancel} />}
      {step === "removing" && <Text dimColor>Removing…</Text>}
      {step === "done" && selected && (
        <Box flexDirection="column" gap={1}>
          <StatusBar message={`'${selected.name}' removed successfully!`} type="success" />
          <Text dimColor>To delete config: rm -rf {selected.configDir}</Text>
        </Box>
      )}
      {step !== "removing" && <QuitHint />}
    </ScreenFrame>
  );
};
