import { halfSyncPluginsAndSkills, syncPluginsAndSkills } from "@/config";
import { SyncMode } from "@/constants";

export async function resyncLinks(configDir: string, mode: SyncMode): Promise<void> {
  if (mode === SyncMode.Auto) await syncPluginsAndSkills(configDir);
  else if (mode === SyncMode.HalfManual) await halfSyncPluginsAndSkills(configDir);
}
