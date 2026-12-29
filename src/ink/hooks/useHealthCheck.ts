import { useState, useEffect, useCallback } from "react";
import type { Instance, MigrationMeta } from "@/config";
import {
  runHealthChecks,
  loadHealthStatus,
  saveHealthStatus,
  dismissIssue as dismissIssueAction,
  dismissAllIssues as dismissAllIssuesAction,
  type HealthIssue,
} from "@/health";

function withPreviousDismissals(found: HealthIssue[]): HealthIssue[] {
  const dismissedIds = new Set(
    loadHealthStatus()
      .issues.filter((issue) => issue.dismissed)
      .map((issue) => issue.id),
  );
  return found.map((issue) => ({ ...issue, dismissed: dismissedIds.has(issue.id) ? true : issue.dismissed }));
}

export function useHealthCheck(
  instances: Instance[],
  migrationStatus: MigrationMeta | null,
  instanceMigrationsPending?: boolean,
  enabled = true,
) {
  const [issues, setIssues] = useState<HealthIssue[]>([]);

  const runChecks = useCallback(() => {
    if (!enabled) return;
    try {
      const merged = withPreviousDismissals(runHealthChecks(instances, migrationStatus, instanceMigrationsPending));
      setIssues(merged.filter((i) => !i.resolved && !i.dismissed));
      saveHealthStatus({ lastChecked: new Date().toISOString(), issues: merged });
    } catch {}
  }, [instances, migrationStatus, instanceMigrationsPending, enabled]);

  useEffect(() => {
    runChecks();
  }, [runChecks]);

  const dismiss = useCallback((id: string) => {
    dismissIssueAction(id);
    setIssues((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    dismissAllIssuesAction();
    setIssues([]);
  }, []);

  return { issues, dismiss, dismissAll, retry: runChecks };
}
