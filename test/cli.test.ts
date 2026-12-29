import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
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
});
