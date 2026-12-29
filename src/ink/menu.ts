import type { HealthIssue } from "@/health";

export type FeatureScreen = "add" | "list" | "info" | "remove" | "autosync" | "resync" | "plugins" | "mcp" | "update";

export type Screen = FeatureScreen | "menu" | "health" | "doctor-result" | "goodbye";

export type MenuChoice = FeatureScreen | "doctor-check" | "doctor-fix" | "doctor-migrate" | "exit";

interface MenuState {
  instanceCount: number;
  hasVersionIssues: boolean;
  instanceMigrationsPending: boolean;
}

interface MenuOption {
  label: string;
  value: MenuChoice;
}

const INSTANCE_OPTIONS: MenuOption[] = [
  { label: "ℹ️  Instance details", value: "info" },
  { label: "🔌 Manage plugins", value: "plugins" },
  { label: "🔄 Sync mode", value: "autosync" },
  { label: "🔗 Re-sync symlinks", value: "resync" },
  { label: "🗑️  Remove instance", value: "remove" },
  { label: "⚙️  MCP servers", value: "mcp" },
];

export function buildMenuOptions({ instanceCount, hasVersionIssues, instanceMigrationsPending }: MenuState) {
  const options: MenuOption[] = [
    { label: "➕ Add new instance", value: "add" },
    { label: "📋 List all instances", value: "list" },
  ];
  if (instanceCount > 0) options.push(...INSTANCE_OPTIONS);
  options.push({ label: "🩺 Doctor check", value: "doctor-check" });
  if (hasVersionIssues) options.push({ label: "🔧 Fix wrappers (3rd-party API)", value: "doctor-fix" });
  if (instanceMigrationsPending) options.push({ label: "⬆️  Run instance migrations", value: "doctor-migrate" });
  options.push({ label: "📦 Check for updates", value: "update" }, { label: "🚪 Exit", value: "exit" });
  return options;
}

export function summarizeIssues(issues: HealthIssue[]) {
  return {
    issueCount: issues.length,
    errorCount: issues.filter((i) => i.severity === "error").length,
    warningCount: issues.filter((i) => i.severity === "warning").length,
    hasVersionIssues: issues.some((i) => i.category === "version"),
  };
}
