type HealthSeverity = "error" | "warning" | "info";
type HealthCategory = "migration" | "config" | "symlink" | "binary" | "settings" | "version";

export interface HealthIssue {
  id: string;
  severity: HealthSeverity;
  category: HealthCategory;
  title: string;
  message: string;
  detail: string | null;
  instanceName: string | null;
  timestamp: string;
  dismissed: boolean;
  resolved: boolean;
  resolutionHint: string | null;
}

export interface HealthStatus {
  lastChecked: string;
  issues: HealthIssue[];
}

export type IssueDraft = Omit<HealthIssue, "timestamp" | "dismissed" | "resolved">;
