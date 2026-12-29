import type { FC } from "react";
import { Box, Text } from "ink";
import { Select, Spinner } from "@inkjs/ui";
import { Footer } from "@/ink/components/Footer";
import { StatusBar } from "@/ink/components/StatusBar";
import { VersionCard } from "./VersionCard";
import { TARGET_LABELS, type UpdateCheck } from "./useUpdateCheck";

const BACK_OPTION = { label: "↩️  Back to menu", value: "back" };

type UpdateView = FC<{ check: UpdateCheck; onBack: () => void }>;

const Notice: FC<{ message: string | null; type: "error" | "success" }> = ({ message, type }) =>
  message ? (
    <Box marginTop={1}>
      <StatusBar message={message} type={type} />
    </Box>
  ) : null;

export const FailedView: UpdateView = ({ check, onBack }) => {
  const { multiInfo, claudeInfo, error, recheck } = check;
  const choose = (value: string) => {
    if (value === "back") onBack();
    else if (value === "recheck") recheck();
  };
  return (
    <>
      {multiInfo && (
        <VersionCard
          label="claude-multi"
          current={multiInfo.current || null}
          latest={multiInfo.latest}
          hasUpdate={multiInfo.updateAvailable}
          failed={!multiInfo.current && !multiInfo.latest}
        />
      )}
      {claudeInfo && <VersionCard label="Claude Code" current={claudeInfo.current} />}
      <Notice message={error} type="error" />
      <Box marginTop={1}>
        <Select options={[{ label: "🔄 Retry", value: "recheck" }, BACK_OPTION]} onChange={choose} />
      </Box>
    </>
  );
};

export const LoadingView: FC = () => (
  <Box marginTop={1}>
    <Spinner label="Checking for updates..." />
  </Box>
);

export const UpdatingView: FC<{ check: UpdateCheck }> = ({ check }) => (
  <>
    <Box marginTop={1}>
      <Spinner label={`Updating ${TARGET_LABELS[check.updatingTarget ?? "claude"]}...`} />
    </Box>
    <Box marginTop={1}>
      <Text dimColor>Do not press ESC: update in progress</Text>
    </Box>
  </>
);

function resultOptions(multiUpdate: boolean, claudeInstalled: boolean) {
  const options = [];
  if (multiUpdate) options.push({ label: "⬆️  Update claude-multi", value: "multi" });
  if (claudeInstalled) options.push({ label: "⬆️  Update Claude Code", value: "claude" });
  options.push({ label: "🔄 Re-check versions", value: "recheck" }, BACK_OPTION);
  return options;
}

export const ResultView: UpdateView = ({ check, onBack }) => {
  const { multiInfo, claudeInfo, error, success, recheck, update } = check;
  const multiUpdate = multiInfo?.updateAvailable ?? false;
  const choose = (value: string) => {
    if (value === "back") onBack();
    else if (value === "recheck") recheck();
    else if (value === "multi" || value === "claude") update(value);
  };
  return (
    <>
      <VersionCard
        label="claude-multi"
        current={multiInfo?.current ?? null}
        latest={multiInfo?.latest ?? ""}
        hasUpdate={multiUpdate}
      />
      <VersionCard label="Claude Code" current={claudeInfo?.current ?? null} />
      <Notice message={error} type="error" />
      <Notice message={success} type="success" />
      <Box marginTop={1}>
        <Select options={resultOptions(multiUpdate, Boolean(claudeInfo?.current))} onChange={choose} />
      </Box>
      <Footer />
    </>
  );
};
