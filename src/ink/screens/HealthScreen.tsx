import { useState, type FC } from "react";
import { Box, Text, useInput } from "ink";
import { Select } from "@inkjs/ui";
import { BackHint, ScreenFrame } from "@/ink/components/ScreenFrame";
import { StatusBar } from "@/ink/components/StatusBar";
import { TreeRow } from "@/ink/components/TreeRow";
import { useNavigation } from "@/ink/hooks/useNavigation";
import type { HealthIssue } from "@/health";

interface HealthScreenProps {
  issues: HealthIssue[];
  onDismiss: (id: string) => void;
  onDismissAll: () => void;
  onRetry: () => void;
  onFix: () => void;
  onBack: () => void;
}

const SEVERITY_ICONS: Record<string, string> = {
  error: "❌",
  warning: "⚠",
  info: "ℹ️",
};

const IssueList: FC<{ issues: HealthIssue[]; onSelect: (id: string) => void }> = ({ issues, onSelect }) => {
  const options = issues.map((issue) => ({
    label: `${SEVERITY_ICONS[issue.severity] ?? "•"} ${issue.title}`,
    value: issue.id,
  }));
  return (
    <Box flexDirection="column" gap={1}>
      <Text bold>{issues.length} issue(s) found: select one to view:</Text>
      <Select options={options} visibleOptionCount={options.length} onChange={onSelect} />
      <Box marginTop={1} flexDirection="column">
        {issues.some((i) => i.category === "version") && (
          <Box marginBottom={1}>
            <Text color="cyan" bold>
              f
            </Text>
            <Text color="cyan"> fix wrappers </Text>
            <Text dimColor>│</Text>
          </Box>
        )}
        <Text dimColor>D dismiss all │ r retry │ ESC back</Text>
      </Box>
    </Box>
  );
};

const IssueDetail: FC<{ issue: HealthIssue }> = ({ issue }) => (
  <Box flexDirection="column" gap={1}>
    <Text bold>{issue.title}</Text>
    <Box marginLeft={2} flexDirection="column">
      <TreeRow label="Severity:">
        <Text color={issue.severity === "error" ? "red" : "yellow"}>{issue.severity}</Text>
      </TreeRow>
      {issue.instanceName && (
        <TreeRow label="Instance:">
          <Text>{issue.instanceName}</Text>
        </TreeRow>
      )}
      <TreeRow label="Detail:">
        <Text>{issue.message}</Text>
      </TreeRow>
      {issue.detail && (
        <TreeRow label="Info:">
          <Text dimColor>{issue.detail}</Text>
        </TreeRow>
      )}
      {issue.resolutionHint && (
        <TreeRow label="Fix:" last>
          <Text dimColor>{issue.resolutionHint}</Text>
        </TreeRow>
      )}
    </Box>
    <Box marginTop={1}>
      <Text dimColor>d dismiss │ ESC back</Text>
    </Box>
  </Box>
);

export const HealthScreen: FC<HealthScreenProps> = ({ issues, onDismiss, onDismissAll, onRetry, onFix, onBack }) => {
  const [selected, setSelected] = useState<HealthIssue | null>(null);

  useNavigation(() => {
    if (selected) setSelected(null);
    else onBack();
  });

  useInput((input) => {
    if (selected) {
      if (input !== "d") return;
      onDismiss(selected.id);
      setSelected(null);
    } else if (input === "D") onDismissAll();
    else if (input === "r") onRetry();
    else if (input === "f") onFix();
  });

  if (issues.length === 0) {
    return (
      <ScreenFrame title="💚 System Health">
        <StatusBar message="All systems healthy!" type="success" />
        <BackHint />
      </ScreenFrame>
    );
  }

  return (
    <ScreenFrame title="⚠ System Health">
      {selected ? (
        <IssueDetail issue={selected} />
      ) : (
        <IssueList issues={issues} onSelect={(id) => setSelected(issues.find((i) => i.id === id) ?? null)} />
      )}
      <BackHint />
    </ScreenFrame>
  );
};
