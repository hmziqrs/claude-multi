import chalk from "chalk";
import type { Command } from "commander";
import prompts from "prompts";
import {
  detectBrokenSymlinks,
  getSyncMode,
  halfSyncPluginsAndSkills,
  listInstances,
  syncModeLabel,
  syncPluginsAndSkills,
  type Instance,
} from "@/config";
import { failWith, requireInstance, runGuarded } from "@/commands/shared";
import { SyncMode } from "@/constants";
import { toMessage } from "@/errors";
import { print } from "@/output";

interface RepairResult {
  instance: Instance;
  mode: SyncMode;
  diagnosis: ReturnType<typeof detectBrokenSymlinks>;
  fixed: boolean;
  failure: string | null;
}

async function selectTargets(instances: Instance[], names: string[], fixAll: boolean): Promise<Instance[] | null> {
  if (fixAll) return instances;
  if (names.length > 0) return Promise.all(names.map(requireInstance));

  const response = await prompts({
    type: "multiselect",
    name: "selected",
    message: "Select instances to fix:",
    choices: instances.map((instance) => ({
      title: `${instance.name} (${getSyncMode(instance)})`,
      value: instance,
    })),
  });
  const selected = response.selected as Instance[] | undefined;
  return selected?.length ? selected : null;
}

async function resync(configDir: string, mode: SyncMode): Promise<string | null> {
  const sync = mode === SyncMode.Auto ? syncPluginsAndSkills : halfSyncPluginsAndSkills;
  try {
    await sync(configDir);
  } catch (err: unknown) {
    return toMessage(err);
  }
  const stillBroken = detectBrokenSymlinks(configDir).broken;
  return stillBroken.length > 0 ? `Still broken: ${stillBroken.join(", ")}` : null;
}

async function repair(instance: Instance): Promise<RepairResult> {
  const diagnosis = detectBrokenSymlinks(instance.configDir);
  const mode = getSyncMode(instance);
  if (diagnosis.broken.length === 0 || mode === SyncMode.FullManual) {
    return { instance, mode, diagnosis, fixed: false, failure: null };
  }
  const failure = await resync(instance.configDir, mode);
  return { instance, mode, diagnosis, fixed: failure === null, failure };
}

function printBroken({ mode, diagnosis, fixed, failure }: RepairResult): void {
  const broken = diagnosis.broken.join(", ");
  print(chalk.red(`  ❌ Broken: ${broken}`));

  if (fixed) {
    print(chalk.green(`  ✅ Fixed: ${broken}`));
  } else if (mode === SyncMode.FullManual) {
    print(chalk.yellow("  ⚠ Full-manual mode: no symlinks to repair."));
  } else {
    print(chalk.yellow(`  ⚠ Could not repair: ${failure}`));
  }
}

function printResult(result: RepairResult): void {
  const { instance, mode, diagnosis } = result;
  print(chalk.bold(`\n🔍 ${instance.name}`));
  print(`  Config: ${instance.configDir}`);
  print(`  Sync mode: ${syncModeLabel(mode)}`);

  if (diagnosis.all.length === 0) {
    print(chalk.gray("  No symlinks found"));
  } else if (diagnosis.broken.length > 0) {
    printBroken(result);
  } else {
    print(chalk.green(`  ✅ All symlinks OK: ${diagnosis.all.join(", ")}`));
  }
}

async function fixSymlinksCommand(names: string[], fixAll: boolean): Promise<void> {
  const instances = await listInstances();

  if (instances.length === 0) {
    print(chalk.yellow("No instances found."));
    return;
  }

  const targets = await selectTargets(instances, names, fixAll);
  if (!targets) return;

  const results = await Promise.all(targets.map(repair));
  for (const result of results) printResult(result);

  const failed = results.filter((result) => result.failure !== null).map((result) => result.instance.name);
  if (failed.length > 0) failWith(`\n✗ Could not repair: ${failed.join(", ")}`);

  print(chalk.bold("\n✨ Done!"));
}

export function registerFixSymlinks(program: Command): void {
  program
    .command("fix-symlinks [name...]")
    .description("Fix broken symlinks for instances (auto-detects and repairs)")
    .option("-a, --all", "Fix all instances")
    .action((names: string[], options: { all?: boolean }) =>
      runGuarded(() => fixSymlinksCommand(names, Boolean(options.all))),
    );
}
