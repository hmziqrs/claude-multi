import { describe, it, expect } from "bun:test";
import {
  buildWrapperScript,
  extractClaudePathFromWrapper,
  generateWrapperScript,
  generateWindowsWrapperScript,
  getDefaultBinaryPath,
  getClaudePath,
  tryGetClaudePath,
  generateWrapperScriptSafe,
} from "@/wrapper";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { restoreEnv, withPlatform } from "./test-utils";

describe("Wrapper Script Generation", () => {
  describe("Unix wrapper", () => {
    it("should generate a shell script with single-quoted exec", async () => {
      const tmpDir = mkdtempSync(join(tmpdir(), "wrapper-gen-test-"));
      const fakeClaude = join(tmpDir, "claude");
      writeFileSync(fakeClaude, "#!/bin/sh");

      const original = process.env.CLAUDE_MULTI_CLAUDE_PATH;
      process.env.CLAUDE_MULTI_CLAUDE_PATH = fakeClaude;

      try {
        const script = await withPlatform("linux", () =>
          generateWrapperScript({
            name: "test",
            configDir: "/home/user/.claude-test",
            binaryPath: "/usr/local/bin/claude-test",
          }),
        );

        expect(script).toContain("#!/bin/sh");
        expect(script).toContain("CLAUDE_CONFIG_DIR='/home/user/.claude-test'");
        expect(script).toContain(`exec '${fakeClaude}' "$@"`);
      } finally {
        restoreEnv("CLAUDE_MULTI_CLAUDE_PATH", original);
        rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it("safely quotes shell metacharacters and single quotes in paths", async () => {
      const script = await withPlatform("linux", () =>
        buildWrapperScript(
          {
            name: "test",
            configDir: "/tmp/it's-$(whoami)",
            binaryPath: "/usr/local/bin/claude-test",
          },
          "/opt/it's/claude",
        ),
      );

      expect(script).toContain("CLAUDE_CONFIG_DIR='/tmp/it'\\''s-$(whoami)'");
      expect(script).toContain("exec '/opt/it'\\''s/claude' \"$@\"");
      expect(extractClaudePathFromWrapper(script)).toBe("/opt/it's/claude");
    });
  });

  describe("Windows wrapper", () => {
    it("should generate a valid batch wrapper script", () => {
      const tmpDir = mkdtempSync(join(tmpdir(), "wrapper-gen-test-"));
      const fakeClaude = join(tmpDir, "claude");
      writeFileSync(fakeClaude, "#!/bin/sh");

      const original = process.env.CLAUDE_MULTI_CLAUDE_PATH;
      process.env.CLAUDE_MULTI_CLAUDE_PATH = fakeClaude;

      try {
        const script = generateWindowsWrapperScript({
          name: "test",
          configDir: "C:\\Users\\user\\.claude-test",
          binaryPath: "C:\\Users\\user\\AppData\\npm\\claude-test.cmd",
        });

        expect(script).toContain("@echo off");
        expect(script).toContain('set "CLAUDE_CONFIG_DIR=C:\\Users\\user\\.claude-test"');
        expect(script).toContain("%*");
        expect(extractClaudePathFromWrapper(script)).toBe(fakeClaude);
      } finally {
        restoreEnv("CLAUDE_MULTI_CLAUDE_PATH", original);
        rmSync(tmpDir, { recursive: true, force: true });
      }
    });
  });

  describe("getClaudePath", () => {
    it("should use CLAUDE_MULTI_CLAUDE_PATH env var when set", () => {
      const tmpDir = mkdtempSync(join(tmpdir(), "claude-path-test-"));
      const fakeClaude = join(tmpDir, "claude");
      writeFileSync(fakeClaude, "#!/bin/sh");

      const original = process.env.CLAUDE_MULTI_CLAUDE_PATH;
      process.env.CLAUDE_MULTI_CLAUDE_PATH = fakeClaude;

      try {
        const result = getClaudePath();
        expect(result).toBe(fakeClaude);
      } finally {
        restoreEnv("CLAUDE_MULTI_CLAUDE_PATH", original);
        rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it("should throw when CLAUDE_MULTI_CLAUDE_PATH points to missing file", () => {
      const original = process.env.CLAUDE_MULTI_CLAUDE_PATH;
      process.env.CLAUDE_MULTI_CLAUDE_PATH = "/nonexistent/claude";

      try {
        expect(() => getClaudePath()).toThrow();
      } finally {
        restoreEnv("CLAUDE_MULTI_CLAUDE_PATH", original);
      }
    });
  });

  describe("Default binary paths", () => {
    it("should return correct path for Unix", () => {
      const originalPlatform = process.platform;
      Object.defineProperty(process, "platform", {
        value: "linux",
        writable: true,
      });

      try {
        const path = getDefaultBinaryPath("test");
        expect(path).toContain(join(".local", "bin"));
        expect(path).toContain("claude-test");
        expect(path).not.toContain(".cmd");
      } finally {
        Object.defineProperty(process, "platform", {
          value: originalPlatform,
          writable: true,
        });
      }
    });

    it("should return correct path for Windows with .cmd extension", () => {
      const originalPlatform = process.platform;
      Object.defineProperty(process, "platform", {
        value: "win32",
        writable: true,
      });

      try {
        const path = getDefaultBinaryPath("test");
        expect(path).toContain("bun");
        expect(path).toContain("claude-test.cmd");
      } finally {
        Object.defineProperty(process, "platform", {
          value: originalPlatform,
          writable: true,
        });
      }
    });
  });

  describe("tryGetClaudePath", () => {
    it("returns null for missing CLAUDE_MULTI_CLAUDE_PATH override", () => {
      const original = process.env.CLAUDE_MULTI_CLAUDE_PATH;
      const originalPath = process.env.PATH;
      process.env.CLAUDE_MULTI_CLAUDE_PATH = "/absolutely/nonexistent/path/claude";
      process.env.PATH = "/nonexistent";

      try {
        const result = tryGetClaudePath();
        expect(result).toBeNull();
      } finally {
        restoreEnv("CLAUDE_MULTI_CLAUDE_PATH", original);
        restoreEnv("PATH", originalPath);
      }
    });

    it("returns a string when Claude is available", () => {
      const result = tryGetClaudePath();
      if (result !== null) {
        expect(typeof result).toBe("string");
        expect(result.length).toBeGreaterThan(0);
      }
    });
  });

  describe("generateWrapperScriptSafe", () => {
    it("returns null when Claude path cannot be resolved", () => {
      const original = process.env.CLAUDE_MULTI_CLAUDE_PATH;
      const originalPath = process.env.PATH;
      process.env.CLAUDE_MULTI_CLAUDE_PATH = "/nonexistent/claude";
      process.env.PATH = "/nonexistent";

      try {
        const result = generateWrapperScriptSafe({
          name: "test",
          configDir: "/tmp/test",
          binaryPath: "/tmp/test-bin",
        });
        expect(result).toBeNull();
      } finally {
        restoreEnv("CLAUDE_MULTI_CLAUDE_PATH", original);
        restoreEnv("PATH", originalPath);
      }
    });

    it("returns a valid script matching generateWrapperScript when Claude is available", () => {
      const options = { name: "test", configDir: "/tmp/test", binaryPath: "/tmp/test-bin" };
      const result = generateWrapperScriptSafe(options);
      if (result !== null) {
        expect(result).toContain("#!/bin/sh");
        expect(result).toContain("CLAUDE_CONFIG_DIR='/tmp/test'");
        expect(result).toContain("exec");
      }
    });
  });
});
