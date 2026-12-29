import type { Instance } from "@/config";
import { MigrationStatus } from "@/constants";
import { getClaudeMultiVersion } from "@/version";
import { tryGetClaudePath } from "@/wrapper";
import { instanceIssues } from "./instance-checks";
import type { HealthIssue, IssueDraft } from "./types";

interface MigrationState {
  migrationStatus: string;
  failureInfo?: { error: string };
}

function pendingMigrationsIssue(): IssueDraft {
  return {
    id: "instance-migrations-pending",
    severity: "warning",
    category: "migration",
    title: "Instance migrations pending",
    message: "Instance settings are behind the current claude-multi version",
    detail: null,
    instanceName: null,
    resolutionHint: "Run 'claude-multi doctor fix' to migrate",
  };
}

function failedMigrationIssue(state: MigrationState): IssueDraft {
  return {
    id: "migration-failed",
    severity: "error",
    category: "migration",
    title: "Migration failed",
    message: state.failureInfo?.error ?? "Unknown migration error",
    detail: null,
    instanceName: null,
    resolutionHint: "Run 'claude-multi doctor fix' or press ! from the home screen",
  };
}

function migrationIssues(state: MigrationState | null | undefined, pending: boolean | undefined): IssueDraft[] {
  const issues: IssueDraft[] = [];
  if (pending) issues.push(pendingMigrationsIssue());
  if (state?.migrationStatus === MigrationStatus.Failed) issues.push(failedMigrationIssue(state));
  return issues;
}

function stampIssue(draft: IssueDraft, timestamp: string): HealthIssue {
  return {
    id: draft.id,
    severity: draft.severity,
    category: draft.category,
    title: draft.title,
    message: draft.message,
    detail: draft.detail,
    instanceName: draft.instanceName,
    timestamp,
    dismissed: false,
    resolved: false,
    resolutionHint: draft.resolutionHint,
  };
}

export function runHealthChecks(
  instances: Instance[],
  migrationStatus?: MigrationState | null,
  instanceMigrationsPending?: boolean,
): HealthIssue[] {
  const now = new Date().toISOString();
  const expected = { claudePath: tryGetClaudePath(), claudeMultiVersion: getClaudeMultiVersion() };
  const drafts = [
    ...migrationIssues(migrationStatus, instanceMigrationsPending),
    ...instances.flatMap((inst) => instanceIssues(inst, expected)),
  ];
  return drafts.map((draft) => stampIssue(draft, now));
}
