import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CLI = join(import.meta.dir, "..", "src", "cli.ts");
const COMMANDS = [
  "add",
  "remove|rm",
  "list|ls",
  "info",
  "version",
  "update",
  "auto-sync",
  "fix-symlinks",
  "doctor",
  "plugins",
  "mcp",
];
const SPAWN_TIMEOUT_MS = 30_000;

let home: string;
let env: Record<string, string | undefined>;

beforeAll(() => {
  home = mkdtempSync(join(tmpdir(), "claude-multi-cli-"));
  const fakeClaude = join(home, process.platform === "win32" ? "claude.cmd" : "claude");
  writeFileSync(fakeClaude, process.platform === "win32" ? "@echo off\r\nexit /b 0\r\n" : "#!/bin/sh\nexit 0\n", {
    mode: 0o755,
  });
  env = {
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    CLAUDE_MULTI_HOME: home,
    CLAUDE_MULTI_CLAUDE_PATH: fakeClaude,
    CLAUDE_MULTI_INK: "false",
    CLAUDE_MULTI_UPDATE_CHECK: "false",
    FORCE_COLOR: "0",
  };
});

afterAll(() => {
  rmSync(home, { recursive: true, force: true });
});

function run(...args: string[]): { exitCode: number | null; stdout: string; stderr: string } {
  const result = Bun.spawnSync([process.execPath, "run", CLI, ...args], { env, cwd: home });
  return { exitCode: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

describe("cli", () => {
  test(
    "--help lists every command",
    () => {
      const { exitCode, stdout } = run("--help");

      expect(exitCode).toBe(0);
      const listed = stdout
        .slice(stdout.indexOf("Commands:"))
        .split("\n")
        .flatMap((line) => /^ {2}([a-z|-]+)/.exec(line)?.[1] ?? []);
      expect(listed).toEqual(COMMANDS);
    },
    SPAWN_TIMEOUT_MS,
  );

  test(
    "an unknown instance exits 1",
    () => {
      const { exitCode, stderr } = run("info", "missing");

      expect(exitCode).toBe(1);
      expect(stderr).toContain("Instance 'missing' not found");
    },
    SPAWN_TIMEOUT_MS,
  );

  test(
    "fix-symlinks rejects an unknown instance",
    () => {
      const added = run("add", "known", "--skip-prompts");
      expect(added.exitCode).toBe(0);
      const { exitCode, stderr } = run("fix-symlinks", "missing");

      expect(exitCode).toBe(1);
      expect(stderr).toContain("Instance 'missing' not found");
      expect(run("remove", "known", "--force").exitCode).toBe(0);
    },
    SPAWN_TIMEOUT_MS * 2,
  );

  test(
    "add, list and remove --force round trip",
    () => {
      const added = run("add", "roundtrip", "--skip-prompts");
      expect(added.stderr).toBe("");
      expect(added.exitCode).toBe(0);
      expect(added.stdout).toContain("Instance 'roundtrip' created successfully!");

      const listed = run("list");
      expect(listed.exitCode).toBe(0);
      expect(listed.stdout).toContain("● roundtrip");
      expect(listed.stdout).toContain(join(home, ".claude-roundtrip"));

      const removed = run("remove", "roundtrip", "--force");
      expect(removed.exitCode).toBe(0);
      expect(removed.stdout).toContain("Instance 'roundtrip' removed successfully!");
      expect(run("list").stdout).toContain("No instances found.");
    },
    SPAWN_TIMEOUT_MS * 2,
  );

  test(
    "doctor finds nothing on a fresh install",
    () => {
      const fresh = mkdtempSync(join(tmpdir(), "claude-multi-fresh-"));
      const result = Bun.spawnSync([process.execPath, "run", CLI, "doctor"], {
        env: { ...env, HOME: fresh, USERPROFILE: fresh },
        cwd: fresh,
      });
      rmSync(fresh, { recursive: true, force: true });

      expect(result.stdout.toString()).toContain("No issues found!");
    },
    SPAWN_TIMEOUT_MS,
  );

  test(
    "add refuses the default Claude directory as --config",
    () => {
      const claudeDir = join(home, ".claude");
      mkdirSync(join(claudeDir, "plugins"), { recursive: true });
      for (const overlapping of [claudeDir, home, join(claudeDir, "nested", "instance")]) {
        const { exitCode, stderr } = run("add", "selfref", "--config", overlapping, "--copy-all", "--auto-sync");
        expect(exitCode).toBe(1);
        expect(stderr).toContain("overlaps the default Claude config directory");
      }
      expect(readdirSync(claudeDir)).toEqual(["plugins"]);
      expect(run("list").stdout).not.toContain("selfref");
      rmSync(claudeDir, { recursive: true, force: true });
    },
    SPAWN_TIMEOUT_MS * 4,
  );

  test.skipIf(process.platform === "win32")(
    "a stored API key is readable only by its owner",
    () => {
      expect(run("add", "keyed", "--provider", "deepseek", "--api-key", "test-key", "--skip-prompts").exitCode).toBe(0);
      expect(statSync(join(home, ".claude-keyed", "settings.json")).mode & 0o777).toBe(0o600);
      expect(run("remove", "keyed", "--force").exitCode).toBe(0);
    },
    SPAWN_TIMEOUT_MS * 2,
  );

  test(
    "add keeps a file that is not a wrapper and refuses paths of another instance",
    () => {
      const file = join(home, "precious.txt");
      const program = "\u007fELF reads CLAUDE_CONFIG_DIR";
      writeFileSync(file, program);
      expect(run("add", "clobber", "--binary", file, "--skip-prompts").stderr).toContain(
        "is not a claude-multi wrapper",
      );
      expect(run("add", "clobber", "--binary", file, "--copy-all").exitCode).toBe(1);
      expect(readFileSync(file, "utf-8")).toBe(program);

      expect(run("add", "first", "--skip-prompts").exitCode).toBe(0);
      const shared = run("add", "second", "--config", join(home, ".claude-first"), "--skip-prompts");
      expect(shared.stderr).toContain("Instance 'first' already uses the config directory");
      expect(run("remove", "first", "--force").exitCode).toBe(0);
      expect(run("list").stdout).toContain("No instances found.");
    },
    SPAWN_TIMEOUT_MS * 5,
  );

  test(
    "add --copy-mcp links plugins in auto mode",
    () => {
      const claudeDir = join(home, ".claude");
      mkdirSync(join(claudeDir, "plugins"), { recursive: true });
      writeFileSync(join(home, ".claude.json"), JSON.stringify({ mcpServers: { a: { command: "a" } } }));
      expect(run("add", "linked", "--copy-mcp", "--auto-sync").exitCode).toBe(0);

      const instanceDir = join(home, ".claude-linked");
      expect(realpathSync(join(instanceDir, "plugins"))).toBe(realpathSync(join(claudeDir, "plugins")));
      expect(readFileSync(join(instanceDir, ".claude.json"), "utf-8")).toContain('"a"');
      expect(run("mcp", "verify", "linked").stdout).not.toContain("does not load");
      expect(run("remove", "linked", "--force").exitCode).toBe(0);
      rmSync(join(home, ".claude.json"));
      rmSync(claudeDir, { recursive: true, force: true });
    },
    SPAWN_TIMEOUT_MS * 2,
  );

  test(
    "plugins enable stores a bare ID under its marketplace name",
    () => {
      expect(run("add", "enabler", "--skip-prompts").exitCode).toBe(0);
      expect(run("plugins", "enable", "enabler", "foo").exitCode).toBe(0);

      const settings = JSON.parse(readFileSync(join(home, ".claude-enabler", "settings.json"), "utf-8")) as unknown;
      expect(settings).toMatchObject({ enabledPlugins: { "foo@claude-plugins-official": true } });
      expect(run("remove", "enabler", "--force").exitCode).toBe(0);
    },
    SPAWN_TIMEOUT_MS * 3,
  );

  test(
    "mcp verify names a file Claude Code does not load, and mcp copy stops at a corrupt .claude.json",
    () => {
      for (const name of ["mcp-source", "mcp-target"]) {
        expect(run("add", name, "--skip-prompts").exitCode).toBe(0);
      }
      const targetDir = join(home, ".claude-mcp-target");
      writeFileSync(
        join(home, ".claude-mcp-source", "settings.json"),
        JSON.stringify({ mcpServers: { a: { type: "stdio", command: "a" } } }),
      );
      expect(run("mcp", "verify", "mcp-source").stdout).toContain("Claude Code does not load MCP servers from");
      writeFileSync(join(targetDir, ".claude.json"), "{ broken");
      const { exitCode, stderr } = run("mcp", "copy", "mcp-source", "mcp-target");

      expect(exitCode).toBe(1);
      expect(stderr).toContain(".claude.json is corrupted");
      expect(readFileSync(join(targetDir, ".claude.json"), "utf-8")).toBe("{ broken");
      for (const name of ["mcp-source", "mcp-target"]) {
        expect(run("remove", name, "--force").exitCode).toBe(0);
      }
    },
    SPAWN_TIMEOUT_MS * 5,
  );

  test(
    "mcp copy adds the source's servers and keeps every server of the target",
    () => {
      for (const name of ["merge-source", "merge-target"]) {
        expect(run("add", name, "--skip-prompts").exitCode).toBe(0);
      }
      const server = (command: string) => ({ type: "stdio", command });
      const sourceFile = join(home, ".claude-merge-source", ".claude.json");
      const targetFile = join(home, ".claude-merge-target", ".claude.json");
      writeFileSync(
        sourceFile,
        JSON.stringify({ mcpServers: { added: server("new"), same: server("same"), clash: server("source") } }),
      );
      writeFileSync(
        targetFile,
        JSON.stringify({
          userID: "kept",
          mcpServers: { own: server("own"), same: server("same"), clash: server("target") },
        }),
      );

      const { exitCode, stdout } = run("mcp", "copy", "merge-source", "merge-target");

      expect(exitCode).toBe(0);
      expect(stdout).toContain("'merge-target' keeps its own version of: clash\n");
      expect(JSON.parse(readFileSync(targetFile, "utf-8"))).toEqual({
        userID: "kept",
        mcpServers: { added: server("new"), own: server("own"), same: server("same"), clash: server("target") },
      });

      writeFileSync(sourceFile, JSON.stringify({ mcpServers: {} }));
      expect(run("mcp", "copy", "merge-source", "merge-target").exitCode).toBe(0);
      expect(readFileSync(targetFile, "utf-8")).toContain('"own"');
      for (const name of ["merge-source", "merge-target"]) {
        expect(run("remove", name, "--force").exitCode).toBe(0);
      }
    },
    SPAWN_TIMEOUT_MS * 6,
  );

  test(
    "fix-symlinks exits 1 when a link stays broken",
    () => {
      expect(run("add", "dangling", "--skip-prompts", "--auto-sync").exitCode).toBe(0);
      const link = join(home, ".claude-dangling", "skills");
      rmSync(link, { recursive: true, force: true });
      symlinkSync(join(home, "missing-skills"), link, "junction");

      const { exitCode, stderr } = run("fix-symlinks", "dangling");

      expect(exitCode).toBe(1);
      expect(stderr).toContain("Could not repair: dangling");
      expect(run("remove", "dangling", "--force").exitCode).toBe(0);
    },
    SPAWN_TIMEOUT_MS * 3,
  );

  test(
    "plugins remove exits 1 for an unknown ID and still removes the known ones",
    () => {
      expect(run("add", "pruned", "--skip-prompts").exitCode).toBe(0);
      const plugin = join(home, ".claude-pruned", "plugins/marketplaces/claude-plugins-official/plugins/known");
      mkdirSync(plugin, { recursive: true });

      const { exitCode, stderr } = run("plugins", "remove", "pruned", "unknown", "known", "--force");

      expect(exitCode).toBe(1);
      expect(stderr).toContain("Plugin 'unknown' not installed in 'pruned'");
      expect(existsSync(plugin)).toBe(false);
      expect(run("remove", "pruned", "--force").exitCode).toBe(0);
    },
    SPAWN_TIMEOUT_MS * 3,
  );

  test(
    "plugins remove asks first and keeps the plugin without a yes",
    () => {
      expect(run("add", "guarded", "--skip-prompts").exitCode).toBe(0);
      const plugin = join(home, ".claude-guarded", "plugins/marketplaces/claude-plugins-official/plugins/known");
      mkdirSync(plugin, { recursive: true });

      const unattended = run("plugins", "remove", "guarded", "known");
      expect(unattended.exitCode).toBe(1);
      expect(unattended.stderr).toContain("Confirmation required");
      expect(existsSync(plugin)).toBe(true);

      const preload = join(home, "decline-removal.ts");
      writeFileSync(
        preload,
        `import prompts from ${JSON.stringify(Bun.resolveSync("prompts", import.meta.dir))};
process.stdin.isTTY = true;
prompts.inject([false]);
`,
      );
      const declined = Bun.spawnSync(
        [process.execPath, "--preload", preload, CLI, "plugins", "remove", "guarded", "known"],
        { env, cwd: home },
      );
      expect(declined.stdout.toString()).toContain("Removal cancelled.");
      expect(existsSync(plugin)).toBe(true);

      expect(run("plugins", "remove", "guarded", "known", "--force").exitCode).toBe(0);
      expect(existsSync(plugin)).toBe(false);
      expect(run("remove", "guarded", "--force").exitCode).toBe(0);
    },
    SPAWN_TIMEOUT_MS * 5,
  );

  test(
    "doctor rejects an unknown action",
    () => {
      const { exitCode, stderr } = run("doctor", "fxi");

      expect(exitCode).toBe(1);
      expect(stderr).toContain("Unknown action: fxi");
    },
    SPAWN_TIMEOUT_MS,
  );

  test.skipIf(process.platform === "win32")(
    "a failed self-update exits 1",
    () => {
      const fakeBin = join(home, "failing-package-managers");
      mkdirSync(fakeBin);
      for (const name of ["bun", "npm", "pnpm"]) {
        writeFileSync(join(fakeBin, name), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
      }
      const preload = join(home, "accept-update.ts");
      writeFileSync(
        preload,
        `import prompts from ${JSON.stringify(Bun.resolveSync("prompts", import.meta.dir))};
globalThis.fetch = (() => Promise.resolve(Response.json({ version: "999.0.0" }))) as unknown as typeof fetch;
prompts.inject([true]);
`,
      );

      const result = Bun.spawnSync([process.execPath, "--preload", preload, CLI, "list"], {
        env: { ...env, PATH: `${fakeBin}:/usr/bin:/bin`, CLAUDE_MULTI_UPDATE_CHECK: "true" },
        cwd: home,
      });

      expect(result.stderr.toString()).toContain("Failed to update claude-multi");
      expect(result.exitCode).toBe(1);
    },
    SPAWN_TIMEOUT_MS,
  );

  test(
    "doctor reports a failed config migration and doctor fix retries it",
    () => {
      const configFile = join(home, ".claude-multi", "config.json");
      const healthy = readFileSync(configFile, "utf-8");
      const failed = {
        ...(JSON.parse(healthy) as object),
        version: "1.0.0",
        migrationMeta: { migrationStatus: "failed", failureInfo: { error: "disk full" } },
      };
      writeFileSync(configFile, JSON.stringify(failed));
      expect(run("doctor").stdout).toContain("disk full");
      expect(run("doctor", "fix").exitCode).toBe(0);

      const repaired = JSON.parse(readFileSync(configFile, "utf-8")) as unknown;
      expect(repaired).toMatchObject({ version: "2.0.0", migrationMeta: { migrationStatus: "completed" } });
      const [backup] = readdirSync(join(home, ".claude-multi", "backups"));
      expect(readdirSync(join(home, ".claude-multi", "backups", backup ?? ""))).toContain("config.json");
    },
    SPAWN_TIMEOUT_MS * 2,
  );
});
