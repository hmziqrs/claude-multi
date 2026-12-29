import { useState } from "react";
import { loadConfig, retryFailedMigration, saveConfigAtomic, type Instance } from "@/config";
import { toMessage } from "@/errors";
import { fixWrapperVersions } from "@/health";
import type { DoctorOutcome } from "@/ink/screens/DoctorResult";
import { needsInstanceMigration, runInstanceMigrations } from "@/migration";
import { tryGetClaudePath } from "@/wrapper";

const MIGRATIONS_UNFINISHED = "Migrations did not finish. Another claude-multi process may be running them.";

type MigrationOutcome = Pick<DoctorOutcome, "migratedCount" | "problems">;

async function migrateInstances(): Promise<MigrationOutcome> {
  const unfinished = { migratedCount: 0, problems: [MIGRATIONS_UNFINISHED] };
  try {
    if ((await retryFailedMigration()) === "locked") return unfinished;
    const config = await loadConfig();
    if (!needsInstanceMigration(config)) return { migratedCount: 0, problems: [] };
    const migrated = await runInstanceMigrations(config);
    if (needsInstanceMigration(migrated)) return unfinished;
    await saveConfigAtomic(migrated);
    return { migratedCount: config.instances.length, problems: [] };
  } catch (err: unknown) {
    return { migratedCount: 0, problems: [`Migration failed: ${toMessage(err)}`] };
  }
}

function repairWrappers(instances: Instance[]): Pick<DoctorOutcome, "fixedCount" | "problems"> {
  if (!tryGetClaudePath()) return { fixedCount: 0, problems: ["Claude Code not found in PATH. Install it first."] };
  const { fixed, failed } = fixWrapperVersions(instances);
  return { fixedCount: fixed.length, problems: failed.map((name) => `Could not rewrite the wrapper for '${name}'`) };
}

export function useDoctorFix(instances: Instance[], reload: () => Promise<void>, onDone: () => void) {
  const [outcome, setOutcome] = useState<DoctorOutcome>({ fixedCount: 0, migratedCount: 0, problems: [] });
  const [running, setRunning] = useState(false);

  const fix = async () => {
    if (running) return;
    setRunning(true);
    try {
      const wrappers = repairWrappers(instances);
      const { migratedCount, problems } = await migrateInstances();
      setOutcome({
        fixedCount: wrappers.fixedCount,
        migratedCount,
        problems: [...wrappers.problems, ...problems],
      });
      await reload();
      onDone();
    } finally {
      setRunning(false);
    }
  };

  return { outcome, run: () => void fix().catch(() => {}) };
}
