import { useState, useEffect, useCallback } from "react";
import type { Instance, MigrationMeta } from "@/config";
import { toMessage } from "@/errors";
import {
  runHealthChecks,
  loadHealthStatus,
  saveHealthStatus,
  dismissIssue as dismissIssueAction,
  dismissAllIssues as dismissAllIssuesAction,
  type HealthIssue,
} from "@/health";

function checkFailedIssue(err: unknown): HealthIssue {
  return {
    id: "health-check-failed",
    severity: "error",
    category: "config",
    title: "Health check failed",
    message: toMessage(err),
    detail: null,
    instanceName: null,
    timestamp: new Date().toISOString(),
    dismissed: false,
    resolved: false,
    resolutionHint: "Run 'claude-multi doctor' to see the error, or press r to retry",
  };
}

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
    let merged: HealthIssue[];
    try {
      merged = withPreviousDismissals(runHealthChecks(instances, migrationStatus, instanceMigrationsPending));
    } catch (err: unknown) {
      setIssues([checkFailedIssue(err)]);
      return;
    }
    setIssues(merged.filter((i) => !i.resolved && !i.dismissed));
    try {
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
