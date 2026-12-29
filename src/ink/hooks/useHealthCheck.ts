import { useState, useEffect, useCallback } from "react";
import type { Instance } from "@/config";
import type { MigrationMeta } from "@/config";
import {
  runHealthChecks,
  loadHealthStatus,
  saveHealthStatus,
  dismissIssue as dismissIssueAction,
  dismissAllIssues as dismissAllIssuesAction,
  type HealthIssue,
} from "@/health";

export function useHealthCheck(
  instances: Instance[],
  migrationStatus: MigrationMeta | null,
  instanceMigrationsPending?: boolean,
  enabled = true,
) {
  const [issues, setIssues] = useState<HealthIssue[]>([]);
  const [checking, setChecking] = useState(false);

  const runChecks = useCallback(() => {
    if (!enabled) return;
    setChecking(true);
    try {
      const found = runHealthChecks(instances, migrationStatus, instanceMigrationsPending);
      const previous = loadHealthStatus();

      const dismissedMap = new Map<string, boolean>();
      for (const i of previous.issues) {
        if (i.dismissed) dismissedMap.set(i.id, true);
      }
      const merged = found.map((issue) => ({
        ...issue,
        dismissed: dismissedMap.has(issue.id) ? true : issue.dismissed,
      }));

      saveHealthStatus({
        lastChecked: new Date().toISOString(),
        issues: merged,
      });

      setIssues(merged.filter((i) => !i.resolved && !i.dismissed));
    } catch {
    } finally {
      setChecking(false);
    }
  }, [instances, migrationStatus, instanceMigrationsPending, enabled]);

  useEffect(() => {
    if (!enabled) return;
    runChecks();
  }, [runChecks, enabled]);

  const dismiss = useCallback((id: string) => {
    dismissIssueAction(id);
    setIssues((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    dismissAllIssuesAction();
    setIssues([]);
  }, []);

  const retry = useCallback(() => {
    runChecks();
  }, [runChecks]);

  return { issues, checking, runChecks, dismiss, dismissAll, retry };
}
