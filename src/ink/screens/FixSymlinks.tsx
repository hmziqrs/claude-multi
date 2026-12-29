import { useState, type FC } from "react";
import { Box, Text } from "ink";
import { MultiSelect } from "@inkjs/ui";
import { NoInstances, QuitHint, ScreenFrame } from "@/ink/components/ScreenFrame";
import { useConfig } from "@/ink/hooks/useConfig";
import { useNavigation } from "@/ink/hooks/useNavigation";
import { useStaggeredReveal, useFadeIn } from "@/ink/hooks/useAnimations";
import { resyncLinks } from "@/ink/util/resync-links";
import { detectBrokenSymlinks, getSyncMode, type Instance } from "@/config";

const TITLE = "🔄 Re-sync Symlinks";

type Step = "select" | "fixing" | "done";

interface FixResult {
  name: string;
  broken: string[];
  all: string[];
  fixed: boolean;
}

async function fixInstance(instance: Instance): Promise<FixResult> {
  const { broken, all } = detectBrokenSymlinks(instance.configDir);
  const result = { name: instance.name, broken, all };
  if (broken.length === 0) return { ...result, fixed: true };
  try {
    await resyncLinks(instance.configDir, getSyncMode(instance));
    return { ...result, fixed: detectBrokenSymlinks(instance.configDir).broken.length === 0 };
  } catch {
    return { ...result, fixed: false };
  }
}

const LinkStatus: FC<{ result: FixResult }> = ({ result }) => {
  const { broken, all, fixed } = result;
  if (broken.length > 0) {
    return fixed ? (
      <Text color="green">✅ Fixed: {broken.join(", ")}</Text>
    ) : (
      <Text color="red">❌ Failed: {broken.join(", ")}</Text>
    );
  }
  return all.length > 0 ? (
    <Text color="green">✅ All OK: {all.join(", ")}</Text>
  ) : (
    <Text dimColor>no symlinks (manual)</Text>
  );
};

const SymlinkResults: FC<{ results: FixResult[] }> = ({ results }) => {
  const visibleCount = useStaggeredReveal(results.length, 80);
  const showDone = useFadeIn(results.length * 80 + 100);

  return (
    <Box flexDirection="column" gap={0}>
      {results.slice(0, visibleCount).map((result) => (
        <Box key={result.name} marginLeft={2} flexDirection="column">
          <Box gap={1}>
            <Text bold>{result.name}</Text>
            <LinkStatus result={result} />
          </Box>
        </Box>
      ))}
      {showDone && (
        <Box marginTop={1}>
          <Text bold>✨ Done!</Text>
        </Box>
      )}
    </Box>
  );
};

export const FixSymlinks: FC<{ onBack: () => void }> = ({ onBack }) => {
  const { instances } = useConfig();
  const [step, setStep] = useState<Step>("select");
  const [results, setResults] = useState<FixResult[]>([]);

  useNavigation(onBack);

  if (instances.length === 0) return <NoInstances title={TITLE} />;

  const options = instances.map((i) => ({ label: `${i.name} (${getSyncMode(i)})`, value: i.name }));

  const fixSelected = async (names: string[]) => {
    setStep("fixing");
    const selected = names.flatMap((name) => instances.find((i) => i.name === name) ?? []);
    setResults(await Promise.all(selected.map(fixInstance)));
    setStep("done");
  };

  return (
    <ScreenFrame title={TITLE}>
      {step === "select" && (
        <Box flexDirection="column" gap={1}>
          <Text>Select instances to fix:</Text>
          <MultiSelect
            options={options}
            visibleOptionCount={options.length}
            onSubmit={(names) => void fixSelected(names)}
          />
        </Box>
      )}
      {step === "fixing" && <Text dimColor>Fixing symlinks…</Text>}
      {step === "done" && <SymlinkResults results={results} />}
      <QuitHint />
    </ScreenFrame>
  );
};
