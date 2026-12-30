import chalk from "chalk";
import type { Command } from "commander";
import prompts from "prompts";
import { failWith, failWithHint, runGuarded } from "@/commands/shared";
import { listInstances, loadConfig, retryFailedMigration, saveConfigAtomic, type Instance } from "@/config";
import { fixWrapperVersions, runHealthChecks, type HealthIssue } from "@/health";
import { getMigrationStatus, needsInstanceMigration, runInstanceMigrations } from "@/migration";
import { print, printError } from "@/output";
import { getClaudeMultiVersion } from "@/version";
import { tryGetClaudePath } from "@/wrapper";

const MIGRATION_LOCKED = "✗ Another claude-multi process is running a migration. Try again when it finishes.";

function repairWrappers(instances: Instance[]): boolean {
  const { fixed, failed } = fixWrapperVersions(instances);
  if (fixed.length > 0) {
    print(chalk.green(`✓ Fixed ${fixed.length} wrapper(s) to use resolved Claude version:`));
    for (const name of fixed) print(chalk.gray(`  • ${name}`));
  }
  if (failed.length > 0) {
    printError(chalk.red(`✗ Could not rewrite ${failed.length} wrapper(s): ${failed.join(", ")}`));
    return false;
  }
  if (fixed.length === 0) print(chalk.gray("  All wrappers already use the correct Claude version"));
  return true;
}

async function repairConfigMigration(): Promise<boolean> {
  const outcome = await retryFailedMigration();
  if (outcome === "completed") print(chalk.green("✓ Retried the failed config migration"));
  if (outcome === "locked") printError(chalk.red(MIGRATION_LOCKED));
  return outcome !== "locked";
}

async function offerInstanceMigrations(): Promise<boolean> {
  const config = await loadConfig();
  if (!needsInstanceMigration(config)) return true;

  const currentVersion = getClaudeMultiVersion();
  print(chalk.cyan(`\nInstance migrations available:`));
  for (const instance of config.instances) {
    print(chalk.gray(`  • ${instance.name}: ${instance.createdWithVersion} → v${currentVersion}`));
  }

  const response = await prompts({
    type: "confirm",
    name: "confirm",
    message: "Run instance migrations?",
    initial: true,
  });
  if (!response.confirm) return true;

  const migrated = await runInstanceMigrations(config);
  if (needsInstanceMigration(migrated)) {
    printError(chalk.red("✗ Migrations did not finish. Another claude-multi process may be running them."));
    return false;
  }
  await saveConfigAtomic(migrated);
  print(chalk.green(`✓ Migrated ${config.instances.length} instance(s) to v${currentVersion}`));
  return true;
}

async function fixIssues(instances: Instance[]): Promise<void> {
  print(chalk.bold("\n🔧 Doctor Fix\n"));

  const claudePath = tryGetClaudePath() ?? failWith("Claude Code not found in PATH. Please install it first.");
  print(chalk.gray(`Using claude at: ${claudePath}`));

  const wrappersRepaired = repairWrappers(instances);
  const migrated = (await repairConfigMigration()) && (await offerInstanceMigrations());
  if (!wrappersRepaired || !migrated) failWith("\n✗ Doctor fix did not finish. See the errors above.");

  print(chalk.green("\n✓ Doctor fix complete!"));
}

function printIssue(issue: HealthIssue): void {
  const isError = issue.severity === "error";
  const color = isError ? chalk.red : chalk.yellow;
  print(color(`  ${isError ? "✗" : "⚠"} ${issue.title}`));
  print(chalk.gray(`    ${issue.message}`));
  if (issue.resolutionHint) print(chalk.gray(`    Fix: ${issue.resolutionHint}`));
  print();
}

async function reportIssues(instances: Instance[]): Promise<void> {
  print(chalk.bold("\n🔍 Doctor Check\n"));
  const config = await loadConfig();
  const issues = runHealthChecks(instances, getMigrationStatus(config), needsInstanceMigration(config));

  if (issues.length === 0) {
    print(chalk.green("✓ No issues found!"));
    return;
  }

  print(chalk.yellow(`Found ${issues.length} issue(s):\n`));
  for (const issue of issues) printIssue(issue);
  print(chalk.gray("Run 'claude-multi doctor fix' to auto-fix"));
}

async function doctorCommand(action: string): Promise<void> {
  if (action !== "fix" && action !== "check") {
    failWithHint(`✗ Unknown action: ${action}`, "Available actions: check, fix");
  }
  const instances = await listInstances();
  if (action === "fix") {
    await fixIssues(instances);
  } else {
    await reportIssues(instances);
  }
}

export function registerDoctor(program: Command): void {
  program
    .command("doctor")
    .description("Diagnose and fix common issues")
    .argument("[action]", "Action to perform (fix, check)", "check")
    .action((action: string) => runGuarded(() => doctorCommand(action)));
}
