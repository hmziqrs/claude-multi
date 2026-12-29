import chalk from "chalk";
import type { Command } from "commander";
import { failWith, requireInstance, runGuarded } from "@/commands/shared";
import { getSyncMode, syncModeLabel, updateInstanceSyncMode } from "@/config";
import { canConvertSyncMode, SYNC_MODE_ORDER, SyncMode } from "@/constants";
import { print } from "@/output";

function parseStatus(status: string): SyncMode {
  const normalized = status.toLowerCase();
  if (normalized === "on" || normalized === "true" || status === "1") return SyncMode.Auto;
  if (normalized === "off" || normalized === "false" || status === "0") return SyncMode.FullManual;
  const mode = SYNC_MODE_ORDER.find((candidate) => candidate === normalized);
  return mode ?? failWith(`✗ Unknown sync mode '${status}'. Use: auto, half-manual, full-manual, on, off`);
}

async function autoSyncCommand(name: string, status: string): Promise<void> {
  const instance = await requireInstance(name);
  const currentMode = getSyncMode(instance);
  const newMode = parseStatus(status);

  if (currentMode === newMode) {
    print(chalk.yellow(`Sync mode is already '${syncModeLabel(newMode)}' for '${name}'`));
    return;
  }

  const from = syncModeLabel(currentMode);
  const to = syncModeLabel(newMode);
  if (!canConvertSyncMode(currentMode, newMode)) {
    failWith(
      `✗ Cannot convert from '${from}' to '${to}'. Only downgrades are allowed (auto → half-manual → full-manual).`,
    );
  }

  print(chalk.bold(`\n🔄 Converting '${name}' from ${from} → ${to}...\n`));
  await updateInstanceSyncMode(name, newMode);
  print(chalk.green(`\n✓ Sync mode set to '${to}' for '${name}'`));
}

export function registerAutoSync(program: Command): void {
  program
    .command("auto-sync <name> <status>")
    .description("Set sync mode for plugins/skills (auto, half-manual, full-manual, on, off)")
    .action((name: string, status: string) => runGuarded(() => autoSyncCommand(name, status)));
}
