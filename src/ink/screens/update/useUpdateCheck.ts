import { useCallback, useEffect, useState } from "react";
import { useApp, useInput } from "ink";
import { useMessage } from "@/ink/hooks/useMessage";
import { print } from "@/output";
import {
  checkForClaudeMultiUpdates,
  upgradeClaudeMulti,
  getClaudeCodeVersion,
  updateClaudeCode,
  type ClaudeMultiUpdateInfo,
} from "@/version";

type UpdateStep = "loading" | "result" | "updating" | "check-failed";

type UpdateTarget = "multi" | "claude";

export const TARGET_LABELS: Record<UpdateTarget, string> = { multi: "claude-multi", claude: "Claude Code" };

interface ClaudeInfo {
  current: string | null;
}

export function claudeUpdateMessage(before: string | null, current: string | null): string {
  if (current && before && current !== before) return `Claude Code updated to v${current}`;
  return current ? "Claude Code is up to date" : "Claude Code update finished";
}

function useVersionCheck() {
  const { error, success, setError, setSuccess, clear } = useMessage();
  const [step, setStep] = useState<UpdateStep>("loading");
  const [multiInfo, setMultiInfo] = useState<ClaudeMultiUpdateInfo | null>(null);
  const [claudeInfo, setClaudeInfo] = useState<ClaudeInfo | null>(null);

  const fetchVersions = useCallback(() => {
    checkForClaudeMultiUpdates()
      .then((multi) => {
        const claude = { current: getClaudeCodeVersion() };
        setMultiInfo(multi);
        setClaudeInfo(claude);
        clear();
        if (!multi.current && !multi.latest && !claude.current) {
          setStep("check-failed");
          setError("Could not reach npm registry");
        } else {
          setStep("result");
        }
      })
      .catch(() => {
        setError("Failed to check for updates");
        setStep("check-failed");
      });
  }, [clear, setError]);

  useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  const recheck = () => {
    setStep("loading");
    setMultiInfo(null);
    setClaudeInfo(null);
    fetchVersions();
  };

  return {
    step,
    setStep,
    multiInfo,
    setMultiInfo,
    claudeInfo,
    setClaudeInfo,
    error,
    success,
    setError,
    setSuccess,
    recheck,
  };
}

function useInstaller() {
  const { suspendTerminal } = useApp();
  return async (target: UpdateTarget, install: () => void) => {
    print(`Updating ${TARGET_LABELS[target]}...`);
    await suspendTerminal(install);
  };
}

function useUpdater(check: ReturnType<typeof useVersionCheck>) {
  const [updatingTarget, setUpdatingTarget] = useState<UpdateTarget | null>(null);
  const { claudeInfo, setMultiInfo, setClaudeInfo, setStep, setSuccess, setError } = check;
  const runInstaller = useInstaller();

  const updateMulti = async () => {
    await runInstaller("multi", upgradeClaudeMulti);
    process.exitCode = 0;
    setSuccess(`${TARGET_LABELS.multi} updated successfully`);
    const updated = await checkForClaudeMultiUpdates();
    setMultiInfo(updated);
    if (updated.latest) setSuccess(`claude-multi updated to v${updated.latest}`);
  };

  const updateClaude = async () => {
    const before = claudeInfo?.current ?? null;
    await runInstaller("claude", updateClaudeCode);
    const current = getClaudeCodeVersion();
    setClaudeInfo({ current });
    setSuccess(claudeUpdateMessage(before, current));
  };

  const update = async (target: UpdateTarget) => {
    setUpdatingTarget(target);
    setStep("updating");
    try {
      if (target === "multi") await updateMulti();
      else await updateClaude();
    } catch (err) {
      if (target === "multi") process.exitCode = 1;
      setError(`${TARGET_LABELS[target]}: ${err instanceof Error ? err.message : "Update failed"}`);
    }
    setUpdatingTarget(null);
    setStep("result");
  };

  return { updatingTarget, update: (target: UpdateTarget) => void update(target) };
}

export function useUpdateCheck(onBack: () => void) {
  const { exit } = useApp();
  const check = useVersionCheck();
  const updater = useUpdater(check);

  useInput((input, key) => {
    if (key.escape && check.step === "result") onBack();
    else if (input === "q" && check.step !== "updating") exit();
  });

  return { ...check, ...updater };
}

export type UpdateCheck = ReturnType<typeof useUpdateCheck>;
