import { useState } from "react";
import { loadConfig, saveConfigAtomic, type Instance } from "@/config";
import { fixWrapperVersions } from "@/health";
import type { DoctorCounts } from "@/ink/screens/DoctorResult";
import { needsInstanceMigration, runInstanceMigrations } from "@/migration";

async function migrateInstances(): Promise<number> {
  try {
    const config = await loadConfig();
    if (!needsInstanceMigration(config)) return 0;
    const before = config.instanceMigrationVersion;
    const migrated = await runInstanceMigrations(config);
    if (migrated.instanceMigrationVersion === before) return 0;
    await saveConfigAtomic(migrated);
    return config.instances.length;
  } catch {
    return 0;
  }
}

export function useDoctorFix(instances: Instance[], reload: () => Promise<void>, onDone: () => void) {
  const [counts, setCounts] = useState<DoctorCounts>({ fixedCount: 0, migratedCount: 0 });
  const [running, setRunning] = useState(false);

  const fix = async () => {
    if (running) return;
    setRunning(true);
    try {
      const fixed = fixWrapperVersions(instances);
      const migratedCount = await migrateInstances();
      setCounts({ fixedCount: fixed.length, migratedCount });
      await reload();
      onDone();
    } finally {
      setRunning(false);
    }
  };

  return { counts, run: () => void fix().catch(() => {}) };
}
