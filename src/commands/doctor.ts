import chalk from "chalk";
import type { Command } from "commander";
import prompts from "prompts";
import { failWith, runGuarded } from "@/commands/shared";
import { listInstances, loadConfig, saveConfigAtomic, type Instance } from "@/config";
import { fixWrapperVersions, runHealthChecks, type HealthIssue } from "@/health";
import { needsInstanceMigration, runInstanceMigrations } from "@/migration";
import { print } from "@/output";
import { getClaudeMultiVersion } from "@/version";
import { tryGetClaudePath } from "@/wrapper";

function repairWrappers(instances: Instance[]): void {
  const fixed = fixWrapperVersions(instances);
  if (fixed.length === 0) {
    print(chalk.gray("  All wrappers already use the correct Claude version"));
    return;
  }
  print(chalk.green(`✓ Fixed ${fixed.length} wrapper(s) to use resolved Claude version:`));
  for (const name of fixed) print(chalk.gray(`  • ${name}`));
}

async function offerInstanceMigrations(): Promise<void> {
  const config = await loadConfig();
  if (!needsInstanceMigration(config)) return;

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
  if (!response.confirm) return;

  const migrated = await runInstanceMigrations(config);
  await saveConfigAtomic(migrated);
  print(chalk.green(`✓ Migrated ${config.instances.length} instance(s) to v${currentVersion}`));
}

async function fixIssues(instances: Instance[]): Promise<void> {
  print(chalk.bold("\n🔧 Doctor Fix\n"));

  const claudePath = tryGetClaudePath() ?? failWith("Claude Code not found in PATH. Please install it first.");
  print(chalk.gray(`Using claude at: ${claudePath}`));

  repairWrappers(instances);
  await offerInstanceMigrations();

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
  const issues = runHealthChecks(instances, undefined, needsInstanceMigration(config));

  if (issues.length === 0) {
    print(chalk.green("✓ No issues found!"));
    return;
  }

  print(chalk.yellow(`Found ${issues.length} issue(s):\n`));
  for (const issue of issues) printIssue(issue);
  print(chalk.gray("Run 'claude-multi doctor fix' to auto-fix"));
}

async function doctorCommand(action: string): Promise<void> {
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
