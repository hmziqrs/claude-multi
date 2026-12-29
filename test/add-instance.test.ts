import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { AutoSyncTestHelper, restoreEnv } from "./test-utils";
import { ClaudeMultiError, ErrorCode } from "@/errors";
import {
  addInstance,
  removeInstance,
  loadConfig,
  copySettingsFromDefault,
  copyAllFromDefault,
  readClaudeSettings,
  setTestConfigDir,
  clearTestConfigDir,
  type Instance,
} from "@/config";
import { createWrapper, removeWrapper, getDefaultBinaryPath } from "@/wrapper";

const makeInstance = (name: string, base: string): Instance => ({
  name,
  configDir: join(base, `.claude-${name}`),
  binaryPath: join(base, "bin", `claude-${name}`),
  createdAt: new Date().toISOString(),
});

describe("handleAddInstance (component-level tests)", () => {
  let helper: AutoSyncTestHelper;
  let defaultClaudeDir: string;

  beforeEach(async () => {
    helper = new AutoSyncTestHelper();
    const setup = await helper.setup();
    defaultClaudeDir = setup.defaultClaudeDir;
  });

  afterEach(() => {
    helper.teardown();
    helper.cleanup();
  });

  describe("createWrapper", () => {
    it("should create binary wrapper at specified path", async () => {
      const binDir = join(helper.createTempDir(), "bin");
      const claudePath = join(helper.createTempDir(), "claude");
      const binaryPath = join(binDir, "claude-test");
      const original = process.env.CLAUDE_MULTI_CLAUDE_PATH;
      writeFileSync(claudePath, "");
      process.env.CLAUDE_MULTI_CLAUDE_PATH = claudePath;
      try {
        await createWrapper({
          name: "test",
          configDir: helper.getInstanceConfigDir()!,
          binaryPath,
        });
        expect(readFileSync(binaryPath, "utf-8")).toContain(claudePath);
        removeWrapper(binaryPath);
        expect(existsSync(binaryPath)).toBe(false);
      } finally {
        restoreEnv("CLAUDE_MULTI_CLAUDE_PATH", original);
      }
    });
  });

  describe("copySettingsFromDefault", () => {
    it("should copy settings from default to target", async () => {
      const configDir = helper.getInstanceConfigDir()!;
      await copySettingsFromDefault(configDir);
      const settings = await readClaudeSettings(configDir);
      expect(settings).not.toBeNull();
      expect(settings!.enabledPlugins).toBeDefined();
    });
  });

  describe("copyAllFromDefault", () => {
    it("should copy all files when requested", async () => {
      const configDir = join(helper.getInstanceConfigDir()!, "..", "test-full");
      await copyAllFromDefault(configDir, false);
      expect(existsSync(join(configDir, "settings.json"))).toBe(true);
      expect(existsSync(join(configDir, "plugins", "plugin1.json"))).toBe(true);
    });
  });

  describe("name validation", () => {
    const NAME_PATTERN = /^[a-zA-Z0-9-_]+$/;

    it("should accept valid names", () => {
      expect(NAME_PATTERN.test("foo")).toBe(true);
      expect(NAME_PATTERN.test("my-instance")).toBe(true);
      expect(NAME_PATTERN.test("test_123")).toBe(true);
      expect(NAME_PATTERN.test("abc-def_456")).toBe(true);
    });

    it("should reject names with spaces", () => {
      expect(NAME_PATTERN.test("foo bar")).toBe(false);
    });

    it("should reject empty or whitespace names", () => {
      expect(NAME_PATTERN.test("")).toBe(false);
      expect(NAME_PATTERN.test("   ")).toBe(false);
    });
  });

  describe("addInstance — config isolation", () => {
    let testConfigDir: string;

    beforeEach(() => {
      testConfigDir = mkdtempSync(join(tmpdir(), "claude-multi-cfg-test-"));
      setTestConfigDir(testConfigDir);
    });

    afterEach(() => {
      clearTestConfigDir();
      rmSync(testConfigDir, { recursive: true, force: true });
    });

    it("rejects duplicate name and leaves exactly one entry in config", async () => {
      const inst = makeInstance("dup", testConfigDir);
      await addInstance(inst);

      let caught: unknown;
      try {
        await addInstance(inst);
      } catch (e) {
        caught = e;
      }

      expect(caught).toBeInstanceOf(ClaudeMultiError);
      expect((caught as ClaudeMultiError).code).toBe(ErrorCode.INSTANCE_ALREADY_EXISTS);

      const config = await loadConfig();
      expect(config.instances.filter((i) => i.name === "dup")).toHaveLength(1);
    });

    it("rollback removes config entry — Phase 4 regression guard", async () => {
      const inst = makeInstance("zombie", testConfigDir);

      await addInstance(inst);
      await removeInstance("zombie").catch(() => {});

      const config = await loadConfig();
      expect(config.instances.find((i) => i.name === "zombie")).toBeUndefined();
    });
  });
});
