import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { chmodSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chdir } from "node:process";
import { ClaudeMultiError, ErrorCode } from "@/errors";
import {
  getClaudeCodeVersion,
  getClaudeMultiVersion,
  parseClaudeVersion,
  updateClaudeCode,
} from "@/version";

describe("getClaudeMultiVersion", () => {
  test("returns a valid semver string regardless of cwd", () => {
    const originalCwd = process.cwd();
    try {
      chdir("/tmp");
      const version = getClaudeMultiVersion();
      expect(typeof version).toBe("string");
      expect(version).toMatch(/^\d+\.\d+\.\d+/);
    } finally {
      chdir(originalCwd);
    }
  });
});

describe("parseClaudeVersion", () => {
  test("extracts the version from claude --version output", () => {
    expect(parseClaudeVersion("2.1.332 (Claude Code)\n")).toBe("2.1.332");
    expect(parseClaudeVersion("2.1.334")).toBe("2.1.334");
    expect(parseClaudeVersion("2.2.0-beta.3 (Claude Code)")).toBe("2.2.0-beta.3");
  });

  test("returns null when there is no version to read", () => {
    expect(parseClaudeVersion("")).toBeNull();
    expect(parseClaudeVersion("command not found")).toBeNull();
  });
});

describe("Claude Code version and update", () => {
  const originalOverride = process.env.CLAUDE_MULTI_CLAUDE_PATH;
  const dirs: string[] = [];

  /** Writes an executable stand-in for `claude`. A function receives the argument log path. */
  function fakeClaude(script: string | ((log: string) => string)): { path: string } {
    const dir = mkdtempSync(join(tmpdir(), "claude-multi-version-"));
    dirs.push(dir);
    const path = join(dir, "claude");
    const log = join(dir, "args.log");
    writeFileSync(path, typeof script === "function" ? script(log) : script);
    chmodSync(path, 0o755);
    return { path };
  }

  beforeEach(() => {
    delete process.env.CLAUDE_MULTI_CLAUDE_PATH;
  });

  afterEach(() => {
    if (originalOverride === undefined) {
      delete process.env.CLAUDE_MULTI_CLAUDE_PATH;
    } else {
      process.env.CLAUDE_MULTI_CLAUDE_PATH = originalOverride;
    }
    for (const dir of dirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test.skipIf(process.platform === "win32")(
    "reads the version from the resolved claude binary",
    () => {
      process.env.CLAUDE_MULTI_CLAUDE_PATH = fakeClaude(
        '#!/bin/sh\necho "9.8.7 (Claude Code)"\n',
      ).path;

      expect(getClaudeCodeVersion()).toBe("9.8.7");
    },
  );

  test.skipIf(process.platform === "win32")(
    "update runs claude update on that binary and nothing else",
    () => {
      let log = "";
      process.env.CLAUDE_MULTI_CLAUDE_PATH = fakeClaude((logPath) => {
        log = logPath;
        return `#!/bin/sh\nprintf '%s\\n' "$*" >> "${logPath}"\nexit 0\n`;
      }).path;

      updateClaudeCode();

      expect(readFileSync(log, "utf-8")).toBe("update\n");
    },
  );

  test.skipIf(process.platform === "win32")("a failed update surfaces as UPDATE_FAILED", () => {
    process.env.CLAUDE_MULTI_CLAUDE_PATH = fakeClaude("#!/bin/sh\nexit 1\n").path;

    let caught: unknown;
    try {
      updateClaudeCode();
    } catch (err) {
      caught = err;
    }

    expect((caught as ClaudeMultiError).code).toBe(ErrorCode.UPDATE_FAILED);
  });
});

describe("Claude Code package references", () => {
  test("no source file names the @anthropic-ai/claude-code npm package", () => {
    const src = join(import.meta.dir, "..", "src");
    const files = readdirSync(src, { recursive: true })
      .filter((entry) => /\.tsx?$/.test(entry))
      .map((entry) => join(src, entry));

    expect(
      files.filter((file) => readFileSync(file, "utf-8").includes("@anthropic-ai/claude-code")),
    ).toEqual([]);
  });
});
