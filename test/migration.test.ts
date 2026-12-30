import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import {
  mkdtempSync,
  rmSync,
  mkdirSync,
  writeFileSync,
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  utimesSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import type { Config } from "@/config";
import { getClaudeMultiVersion } from "@/version";
import { tryGetClaudePath, buildWrapperScript } from "@/wrapper";
import { defined, restoreEnv } from "./test-utils";

const originalEnv = process.env.CLAUDE_MULTI_HOME;
let testDir: string;

function makeConfig(overrides: Partial<Config> = {}): Config {
  return {
    version: "1.0.0",
    instances: [],
    ...overrides,
  };
}

function writeGlmSettings(instDir: string, env: Record<string, string> = {}) {
  mkdirSync(instDir, { recursive: true });
  writeFileSync(
    join(instDir, "settings.json"),
    JSON.stringify({
      env: {
        ANTHROPIC_AUTH_TOKEN: "sk-glm-secret",
        ANTHROPIC_BASE_URL: "https://api.z.ai/api/anthropic",
        ANTHROPIC_MODEL: "glm-5.2[1m]",
        ANTHROPIC_DEFAULT_OPUS_MODEL: "glm-5.2[1m]",
        ANTHROPIC_DEFAULT_SONNET_MODEL: "glm-5.1",
        ANTHROPIC_DEFAULT_HAIKU_MODEL: "glm-5-turbo",
        ANTHROPIC_SMALL_FAST_MODEL: "glm-5-turbo",
        MAX_OUTPUT_TOKENS: "64000",
        ...env,
      },
      includeCoAuthoredBy: false,
      alwaysThinkingEnabled: false,
    }),
  );
}

describe("Migration", () => {
  beforeEach(() => {
    testDir = mkdtempSync(join(tmpdir(), "migration-test-"));
    process.env.CLAUDE_MULTI_HOME = testDir;
  });

  afterEach(() => {
    restoreEnv("CLAUDE_MULTI_HOME", originalEnv);
    try {
      rmSync(testDir, { recursive: true, force: true });
    } catch {}
  });

  describe("needsMigration", () => {
    test("returns true for v1 config", async () => {
      const { needsMigration } = await import("@/migration");
      const config = makeConfig();
      expect(needsMigration(config)).toBe(true);
    });

    test("returns false for v2 config", async () => {
      const { needsMigration, CONFIG_VERSION } = await import("@/migration");
      const config = makeConfig({ version: CONFIG_VERSION });
      expect(needsMigration(config)).toBe(false);
    });

    test("returns false when migration previously failed", async () => {
      const { needsMigration } = await import("@/migration");
      const config = makeConfig({
        migrationMeta: {
          migrationStatus: "failed",
          lastMigrationAt: new Date().toISOString(),
          migratedFromVersion: "1.0.0",
          failureInfo: {
            failedAt: new Date().toISOString(),
            error: "test",
            step: "migration",
            canRetry: true,
          },
        },
      });
      expect(needsMigration(config)).toBe(false);
    });
  });

  describe("clearMigrationFailure", () => {
    test("resets failed status to pending", async () => {
      const { clearMigrationFailure } = await import("@/migration");
      const config = makeConfig({
        migrationMeta: {
          migrationStatus: "failed",
          lastMigrationAt: new Date().toISOString(),
          migratedFromVersion: "1.0.0",
          failureInfo: {
            failedAt: new Date().toISOString(),
            error: "test",
            step: "migration",
            canRetry: true,
          },
        },
      });
      const cleared = clearMigrationFailure(config);
      expect(cleared.migrationMeta?.migrationStatus).toBe("pending");
      expect(defined(cleared.migrationMeta).failureInfo).toBeUndefined();
    });

    test("no-ops when no migrationMeta", async () => {
      const { clearMigrationFailure } = await import("@/migration");
      const config = makeConfig();
      const cleared = clearMigrationFailure(config);
      expect(cleared.migrationMeta).toBeUndefined();
    });
  });

  describe("runMigration", () => {
    test("upgrades v1 config to v2", async () => {
      const { runMigration, CONFIG_VERSION } = await import("@/migration");
      const config = makeConfig();
      const result = runMigration(config);
      expect(result.version).toBe(CONFIG_VERSION);
      expect(result.migrationMeta?.migrationStatus).toBe("completed");
      expect(result.migrationMeta?.migratedFromVersion).toBe("1.0.0");
    });

    test("skips when already at latest version", async () => {
      const { runMigration, CONFIG_VERSION } = await import("@/migration");
      const config = makeConfig({ version: CONFIG_VERSION });
      const result = runMigration(config);
      expect(result.version).toBe(CONFIG_VERSION);
    });

    test("creates backup before migration", async () => {
      const { runMigration } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });
      writeFileSync(join(cmDir, "config.json"), JSON.stringify(makeConfig()));

      const config = makeConfig();
      runMigration(config);

      const backupDir = join(testDir, ".claude-multi", "backups");
      expect(existsSync(backupDir)).toBe(true);
      const backups = readdirSync(backupDir);
      expect(backups.length).toBe(1);
      expect(backups[0]).toContain("v1.0.0-to-v2.0.0");
    });

    test("backs up instance settings.json", async () => {
      const { runMigration } = await import("@/migration");

      const instDir = join(testDir, ".claude-testinst");
      mkdirSync(instDir, { recursive: true });
      writeFileSync(join(instDir, "settings.json"), JSON.stringify({ test: true }));

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const config = makeConfig({
        instances: [
          {
            name: "testinst",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "testinst"),
            createdAt: new Date().toISOString(),
            autoSync: false,
            createdWithVersion: "0.5",
          },
        ],
      });
      writeFileSync(join(cmDir, "config.json"), JSON.stringify(config));

      runMigration(config);

      const backupDir = join(cmDir, "backups");
      const backups = readdirSync(backupDir);
      const instBackup = join(backupDir, defined(backups[0]), "instances", "testinst", "settings.json");
      expect(existsSync(instBackup)).toBe(true);
    });

    test("warns about missing configDir", async () => {
      const { runMigration } = await import("@/migration");

      const config = makeConfig({
        instances: [
          {
            name: "ghost",
            configDir: join(testDir, "nonexistent"),
            binaryPath: join(testDir, "bin", "ghost"),
            createdAt: new Date().toISOString(),
            autoSync: false,
            createdWithVersion: "0.5",
          },
        ],
      });

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const result = runMigration(config);
      expect(result.migrationMeta?.migrationStatus).toBe("completed");
    });

    test("sets failure status on error", async () => {
      const { runMigration } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });
      writeFileSync(join(cmDir, "backups"), "not a dir");

      const config = makeConfig();

      try {
        runMigration(config);
        expect.unreachable("Should have thrown");
      } catch {
        expect(config.migrationMeta?.migrationStatus).toBe("failed");
        expect(config.migrationMeta?.failureInfo).toBeDefined();
        expect(config.migrationMeta?.failureInfo?.error).toBeDefined();
      }
    });
  });

  describe("getMigrationStatus", () => {
    test("returns null when no metadata", async () => {
      const { getMigrationStatus } = await import("@/migration");
      const config = makeConfig();
      expect(getMigrationStatus(config)).toBeNull();
    });

    test("returns metadata when present", async () => {
      const { getMigrationStatus } = await import("@/migration");
      const meta = {
        lastMigrationAt: new Date().toISOString(),
        migratedFromVersion: "1.0.0",
        migrationStatus: "completed" as const,
      };
      const config = makeConfig({ migrationMeta: meta });
      expect(getMigrationStatus(config)).toEqual(meta);
    });
  });

  describe("listBackups", () => {
    test("returns empty array when no backups", async () => {
      const { listBackups } = await import("@/migration");
      expect(listBackups()).toEqual([]);
    });

    test("lists existing backups", async () => {
      const { listBackups, createBackup } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      createBackup(makeConfig());
      createBackup(makeConfig());

      const backups = listBackups();
      expect(backups.length).toBe(2);
    });

    test("keeps only last 3 backups", async () => {
      const { listBackups, createBackup } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      for (let i = 0; i < 5; i++) {
        createBackup(makeConfig());
      }

      const backups = listBackups();
      expect(backups.length).toBe(3);
    });
  });

  describe("Concurrent processes", () => {
    const registry = () => join(testDir, ".claude-multi", "config.json");
    const instance = (name: string) => ({
      name,
      configDir: join(testDir, `.claude-${name}`),
      binaryPath: join(testDir, "bin", name),
      createdAt: new Date().toISOString(),
      createdWithVersion: getClaudeMultiVersion(),
    });

    beforeEach(async () => {
      const { setTestConfigDir } = await import("@/config");
      setTestConfigDir(join(testDir, ".claude-multi"));
      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
    });

    afterEach(async () => {
      const { clearTestConfigDir } = await import("@/config");
      clearTestConfigDir();
    });

    const lockFile = () => join(testDir, ".claude-multi", ".migration.lock");
    const holdLock = () =>
      writeFileSync(lockFile(), JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }));

    test("a load during another process's migration leaves the registry file as it was", async () => {
      const onDisk = JSON.stringify(makeConfig({ instances: [{ ...instance("old"), createdWithVersion: "" }] }));
      writeFileSync(registry(), onDisk);
      holdLock();

      const { loadConfig } = await import("@/config");
      const loaded = await loadConfig();

      expect(loaded.version).toBe("1.0.0");
      expect(readFileSync(registry(), "utf-8")).toBe(onDisk);
      expect(existsSync(join(testDir, ".claude-multi", "backups"))).toBe(false);
    });

    test("a retry during another process's migration reports the lock and writes nothing", async () => {
      const failed = makeConfig({ migrationMeta: { migrationStatus: "failed" } });
      const onDisk = JSON.stringify({ ...failed, instances: [instance("old")] });
      writeFileSync(registry(), onDisk);
      holdLock();
      const { retryFailedMigration, migrateStoredInstances } = await import("@/config");

      expect(await retryFailedMigration()).toBe("locked");
      expect(await migrateStoredInstances()).toBeNull();
      expect(readFileSync(registry(), "utf-8")).toBe(onDisk);
    });

    test("instance migrations keep an instance added after the registry was first read", async () => {
      const { loadConfig, migrateStoredInstances } = await import("@/config");
      writeFileSync(registry(), JSON.stringify({ version: "2.0.0", instances: [instance("first")] }));
      await loadConfig();
      writeFileSync(registry(), JSON.stringify({ version: "2.0.0", instances: [instance("first"), instance("late")] }));

      expect(await migrateStoredInstances()).toBe(2);
      expect((await loadConfig()).instances.map((entry) => entry.name)).toEqual(["first", "late"]);
      expect(existsSync(lockFile())).toBe(false);
    });

    test("backup folders stay inside the backup for an unsafe instance name", async () => {
      const { createBackup } = await import("@/migration");
      const unsafe = { ...instance("unsafe"), name: "../../../../escaped" };
      mkdirSync(unsafe.configDir, { recursive: true });
      writeFileSync(join(unsafe.configDir, "settings.json"), "{}");

      const backup = createBackup(makeConfig({ instances: [unsafe] }));

      expect(existsSync(join(testDir, "escaped"))).toBe(false);
      expect(readdirSync(join(backup, "instances"))).toEqual(["_instance-0"]);
    });
  });

  describe("Instance-level migrations", () => {
    describe("needsInstanceMigration", () => {
      test("returns true when instanceMigrationVersion is behind and migrations exist", async () => {
        const { needsInstanceMigration } = await import("@/migration");
        const config = makeConfig({ instanceMigrationVersion: "0.1.0" });
        expect(needsInstanceMigration(config)).toBe(true);
      });

      test("returns true when instanceMigrationVersion is undefined", async () => {
        const { needsInstanceMigration } = await import("@/migration");
        const config = makeConfig();
        expect(needsInstanceMigration(config)).toBe(true);
      });

      test("returns false when instanceMigrationVersion is current", async () => {
        const { needsInstanceMigration } = await import("@/migration");
        const config = makeConfig({ instanceMigrationVersion: getClaudeMultiVersion() });
        expect(needsInstanceMigration(config)).toBe(false);
      });

      test("returns true when stored is 0.11.0 and a 0.11.1 migration exists", async () => {
        const { needsInstanceMigration } = await import("@/migration");
        const config = makeConfig({ instanceMigrationVersion: "0.11.0" });
        expect(needsInstanceMigration(config)).toBe(true);
      });
    });

    describe("runInstanceMigrations", () => {
      test("skips wrapper regeneration for instances at current version", async () => {
        const { runInstanceMigrations } = await import("@/migration");

        const cmDir = join(testDir, ".claude-multi");
        mkdirSync(cmDir, { recursive: true });
        mkdirSync(join(testDir, "bin"), { recursive: true });

        const instDir = join(testDir, ".claude-skip-test");
        mkdirSync(instDir, { recursive: true });
        const binaryPath = join(testDir, "bin", "skip-test");

        writeFileSync(binaryPath, '#!/bin/sh\n# old wrapper\nexec /old/claude "$@"\n', {
          mode: 0o755,
        });

        const config = makeConfig({
          instanceMigrationVersion: "0.1.0",
          instances: [
            {
              name: "skip-test",
              configDir: instDir,
              binaryPath,
              createdAt: new Date().toISOString(),
              createdWithVersion: getClaudeMultiVersion(),
            },
          ],
        });

        const result = await runInstanceMigrations(config);
        expect(result.instanceMigrationVersion).toBe(getClaudeMultiVersion());

        const content = readFileSync(binaryPath, "utf-8");
        expect(content).toContain("/old/claude");
      });
    });

    describe("0.6.2 instance migration", () => {
      test("uses global claude path, not pinned binary", async () => {
        const { runInstanceMigrations } = await import("@/migration");

        const claudePath = tryGetClaudePath();
        if (!claudePath) return;

        const cmDir = join(testDir, ".claude-multi");
        mkdirSync(cmDir, { recursive: true });
        mkdirSync(join(testDir, "bin"), { recursive: true });

        const instDir = join(testDir, ".claude-global");
        mkdirSync(instDir, { recursive: true });
        const binaryPath = join(testDir, "bin", "global");
        writeFileSync(binaryPath, '#!/bin/sh\nexport CLAUDE_CONFIG_DIR="/old"\nexec "/old/claude" "$@"\n', {
          mode: 0o755,
        });

        const config = makeConfig({
          instanceMigrationVersion: "0.1.0",
          instances: [
            {
              name: "global",
              configDir: instDir,
              binaryPath,
              createdAt: new Date().toISOString(),
              createdWithVersion: "0.5.0",
            },
          ],
        });

        await runInstanceMigrations(config);

        const content = readFileSync(binaryPath, "utf-8");
        expect(content).toContain(`exec '${claudePath}'`);
      });

      test("keeps a file at the binary path that is not a wrapper", async () => {
        const { runInstanceMigrations } = await import("@/migration");
        const binaryPath = join(testDir, "bin", "real-program");
        mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
        mkdirSync(join(testDir, "bin"), { recursive: true });
        const program = "\u007fELF binary reading CLAUDE_CONFIG_DIR\n";
        writeFileSync(binaryPath, program);

        await runInstanceMigrations(
          makeConfig({
            instanceMigrationVersion: "0.1.0",
            instances: [
              {
                name: "real-program",
                configDir: join(testDir, ".claude-real-program"),
                binaryPath,
                createdAt: new Date().toISOString(),
                createdWithVersion: "0.5.0",
              },
            ],
          }),
        );
        expect(readFileSync(binaryPath, "utf-8")).toBe(program);
      });

      test("does not regenerate wrapper when content is identical", async () => {
        const { runInstanceMigrations } = await import("@/migration");

        const cmDir = join(testDir, ".claude-multi");
        mkdirSync(cmDir, { recursive: true });
        mkdirSync(join(testDir, "bin"), { recursive: true });

        const instDir = join(testDir, ".claude-same");
        mkdirSync(instDir, { recursive: true });
        const binaryPath = join(testDir, "bin", "same");

        const claudePath = tryGetClaudePath();
        if (!claudePath) return;
        const inst = { name: "same", configDir: instDir, binaryPath };
        const expectedContent = buildWrapperScript(inst, claudePath);
        writeFileSync(binaryPath, expectedContent, { mode: 0o755 });
        const mtimeBefore = statSync(binaryPath).mtimeMs;

        const config = makeConfig({
          instanceMigrationVersion: "0.1.0",
          instances: [
            {
              name: "same",
              configDir: instDir,
              binaryPath,
              createdAt: new Date().toISOString(),
              createdWithVersion: "0.5.0",
            },
          ],
        });

        await runInstanceMigrations(config);

        const mtimeAfter = statSync(binaryPath).mtimeMs;
        expect(mtimeAfter).toBe(mtimeBefore);
        expect(readFileSync(binaryPath, "utf-8")).toBe(expectedContent);
      });

      test("handles missing wrapper file gracefully", async () => {
        const { runInstanceMigrations } = await import("@/migration");

        const cmDir = join(testDir, ".claude-multi");
        mkdirSync(cmDir, { recursive: true });

        const instDir = join(testDir, ".claude-nowrapper");
        mkdirSync(instDir, { recursive: true });

        const config = makeConfig({
          instanceMigrationVersion: "0.1.0",
          instances: [
            {
              name: "nowrapper",
              configDir: instDir,
              binaryPath: join(testDir, "bin", "nowrapper"),
              createdAt: new Date().toISOString(),
              createdWithVersion: "0.5.0",
            },
          ],
        });

        const result = await runInstanceMigrations(config);
        expect(result.instanceMigrationVersion).toBe(getClaudeMultiVersion());
      });

      test("updates stale migrationVersion in .claude.json", async () => {
        const { runInstanceMigrations } = await import("@/migration");

        const cmDir = join(testDir, ".claude-multi");
        mkdirSync(cmDir, { recursive: true });
        mkdirSync(join(testDir, "bin"), { recursive: true });

        const instDir = join(testDir, ".claude-stale-json");
        mkdirSync(instDir, { recursive: true });
        writeFileSync(join(instDir, ".claude.json"), JSON.stringify({ migrationVersion: 10 }));

        const binaryPath = join(testDir, "bin", "stale-json");
        writeFileSync(binaryPath, '#!/bin/sh\nexec /claude "$@"\n', { mode: 0o755 });

        const config = makeConfig({
          instanceMigrationVersion: "0.1.0",
          instances: [
            {
              name: "stale-json",
              configDir: instDir,
              binaryPath,
              createdAt: new Date().toISOString(),
              createdWithVersion: "0.5.0",
            },
          ],
        });

        await runInstanceMigrations(config);

        const claudeJson = JSON.parse(readFileSync(join(instDir, ".claude.json"), "utf-8"));
        expect(claudeJson.migrationVersion).toBe(13);
      });

      test("does not rewrite .claude.json when already at latest migrationVersion", async () => {
        const { runInstanceMigrations } = await import("@/migration");

        const cmDir = join(testDir, ".claude-multi");
        mkdirSync(cmDir, { recursive: true });
        mkdirSync(join(testDir, "bin"), { recursive: true });

        const instDir = join(testDir, ".claude-ok-json");
        mkdirSync(instDir, { recursive: true });
        writeFileSync(join(instDir, ".claude.json"), JSON.stringify({ migrationVersion: 13 }));

        const binaryPath = join(testDir, "bin", "ok-json");
        writeFileSync(binaryPath, '#!/bin/sh\nexec /claude "$@"\n', { mode: 0o755 });

        const config = makeConfig({
          instanceMigrationVersion: "0.1.0",
          instances: [
            {
              name: "ok-json",
              configDir: instDir,
              binaryPath,
              createdAt: new Date().toISOString(),
              createdWithVersion: "0.5.0",
            },
          ],
        });

        await runInstanceMigrations(config);

        const content = readFileSync(join(instDir, ".claude.json"), "utf-8");
        expect(JSON.parse(content).migrationVersion).toBe(13);
      });

      test("fast path skips .claude.json update for current-version instance", async () => {
        const { runInstanceMigrations } = await import("@/migration");

        const cmDir = join(testDir, ".claude-multi");
        mkdirSync(cmDir, { recursive: true });
        mkdirSync(join(testDir, "bin"), { recursive: true });

        const instDir = join(testDir, ".claude-fastpath-json");
        mkdirSync(instDir, { recursive: true });
        writeFileSync(join(instDir, ".claude.json"), JSON.stringify({ migrationVersion: 5 }));

        const binaryPath = join(testDir, "bin", "fastpath-json");
        writeFileSync(binaryPath, '#!/bin/sh\nexec /old/claude "$@"\n', { mode: 0o755 });

        const config = makeConfig({
          instanceMigrationVersion: "0.1.0",
          instances: [
            {
              name: "fastpath-json",
              configDir: instDir,
              binaryPath,
              createdAt: new Date().toISOString(),
              createdWithVersion: getClaudeMultiVersion(),
            },
          ],
        });

        await runInstanceMigrations(config);

        const content = readFileSync(join(instDir, ".claude.json"), "utf-8");
        expect(JSON.parse(content).migrationVersion).toBe(5);

        const wrapperContent = readFileSync(binaryPath, "utf-8");
        expect(wrapperContent).toContain("/old/claude");
      });

      test("still updates .claude.json when wrapper is missing but instance is not at current version", async () => {
        const { runInstanceMigrations } = await import("@/migration");

        const cmDir = join(testDir, ".claude-multi");
        mkdirSync(cmDir, { recursive: true });

        const instDir = join(testDir, ".claude-no-wrapper-json");
        mkdirSync(instDir, { recursive: true });
        writeFileSync(join(instDir, ".claude.json"), JSON.stringify({ migrationVersion: 8 }));

        const config = makeConfig({
          instanceMigrationVersion: "0.1.0",
          instances: [
            {
              name: "no-wrapper-json",
              configDir: instDir,
              binaryPath: join(testDir, "bin", "no-wrapper-json"),
              createdAt: new Date().toISOString(),
              createdWithVersion: "0.5.0",
            },
          ],
        });

        await runInstanceMigrations(config);

        const content = readFileSync(join(instDir, ".claude.json"), "utf-8");
        expect(JSON.parse(content).migrationVersion).toBe(13);
      });
    });
  });

  describe("loadConfig auto-backfill", () => {
    test("backfills createdWithVersion to legacy version for instances without it", async () => {
      const { LEGACY_INSTANCE_VERSION } = await import("@/migration");
      const { loadConfig, setTestConfigDir, clearTestConfigDir } = await import("@/config");

      mkdirSync(testDir, { recursive: true });

      const config = {
        version: "2.0.0",
        instances: [
          {
            name: "old",
            configDir: join(testDir, ".claude-old"),
            binaryPath: join(testDir, "bin", "old"),
            createdAt: new Date().toISOString(),
          },
        ],
      };
      writeFileSync(join(testDir, "config.json"), JSON.stringify(config));

      setTestConfigDir(testDir);
      try {
        const loaded = await loadConfig();
        expect(loaded.instances[0]?.createdWithVersion).toBe(LEGACY_INSTANCE_VERSION);
      } finally {
        clearTestConfigDir();
      }
    });

    test("preserves existing createdWithVersion values", async () => {
      const { loadConfig, setTestConfigDir, clearTestConfigDir } = await import("@/config");

      mkdirSync(testDir, { recursive: true });

      const config = {
        version: "2.0.0",
        instances: [
          {
            name: "new",
            configDir: join(testDir, ".claude-new"),
            binaryPath: join(testDir, "bin", "new"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.6.1",
          },
        ],
      };
      writeFileSync(join(testDir, "config.json"), JSON.stringify(config));

      setTestConfigDir(testDir);
      try {
        const loaded = await loadConfig();
        expect(loaded.instances[0]?.createdWithVersion).toBe("0.6.1");
      } finally {
        clearTestConfigDir();
      }
    });
  });

  describe("0.6.3 instance migration — provider template sync", () => {
    test("updates MiMo model names to [1m] variants", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-mimo-sync");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "sk-test-key-123",
            ANTHROPIC_BASE_URL: "https://api.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.5-pro",
            ANTHROPIC_SMALL_FAST_MODEL: "mimo-v2.5",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "mimo-sync",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "mimo-sync"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
          },
        ],
      });

      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_MODEL).toBe("mimo-v2.6-pro[1m]");
      expect(settings.env.ANTHROPIC_SMALL_FAST_MODEL).toBeUndefined();
      expect(settings.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
      expect(settings.env.MAX_OUTPUT_TOKENS).toBeUndefined();
    });

    test("preserves existing API key", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-key-preserve");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "sk-my-secret-key",
            ANTHROPIC_BASE_URL: "https://api.deepseek.com/anthropic",
            ANTHROPIC_MODEL: "deepseek-v4-pro",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "key-preserve",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "key-preserve"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
          },
        ],
      });

      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_AUTH_TOKEN).toBe("sk-my-secret-key");
    });

    test("skips instance with unrecognized provider", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-custom");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "sk-test",
            ANTHROPIC_BASE_URL: "https://custom.api.com/anthropic",
            ANTHROPIC_MODEL: "custom-model",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "custom",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "custom"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
          },
        ],
      });

      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_MODEL).toBe("custom-model");
    });

    test("backfills providerTemplate field on detected instance", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-backfill");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "sk-test",
            ANTHROPIC_BASE_URL: "https://api.moonshot.ai/anthropic",
            ANTHROPIC_MODEL: "kimi-k2.5",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "backfill",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "backfill"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
          },
        ],
      });

      const result = await runInstanceMigrations(config);
      expect(result.instances[0]?.providerTemplate).toBe("kimi");
    });

    test("skips instance without settings.json", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-no-settings");
      mkdirSync(instDir, { recursive: true });

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "no-settings",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "no-settings"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
          },
        ],
      });

      const result = await runInstanceMigrations(config);
      expect(defined(result.instances[0]).providerTemplate).toBeUndefined();
    });

    test("preserves mimo-token SGP base URL during migration", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-mimo-sgp");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "tp_test-sgp-key",
            ANTHROPIC_BASE_URL: "https://token-plan-sgp.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.5-pro",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "mimo-sgp",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "mimo-sgp"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
          },
        ],
      });

      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_BASE_URL).toBe("https://token-plan-sgp.xiaomimimo.com/anthropic");
      expect(settings.env.ANTHROPIC_MODEL).toBe("mimo-v2.6-pro[1m]");
      expect(settings.env.ANTHROPIC_AUTH_TOKEN).toBe("tp_test-sgp-key");
    });

    test("preserves mimo-token AMS base URL during migration", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-mimo-ams");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "tp_test-ams-key",
            ANTHROPIC_BASE_URL: "https://token-plan-ams.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.5-pro",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "mimo-ams",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "mimo-ams"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
          },
        ],
      });

      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_BASE_URL).toBe("https://token-plan-ams.xiaomimimo.com/anthropic");
      expect(settings.env.ANTHROPIC_MODEL).toBe("mimo-v2.6-pro[1m]");
      expect(settings.env.ANTHROPIC_AUTH_TOKEN).toBe("tp_test-ams-key");
    });

    test("keeps cn default URL for mimo-token without region override", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-mimo-cn");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "tp_test-cn-key",
            ANTHROPIC_BASE_URL: "https://token-plan-cn.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.5-pro",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "mimo-cn",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "mimo-cn"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
          },
        ],
      });

      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_BASE_URL).toBe("https://token-plan-cn.xiaomimimo.com/anthropic");
      expect(settings.env.ANTHROPIC_MODEL).toBe("mimo-v2.6-pro[1m]");
    });

    test("backfills providerRegion from detected base URL", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-region-backfill");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "tp_test-key",
            ANTHROPIC_BASE_URL: "https://token-plan-sgp.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.5-pro",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "region-backfill",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "region-backfill"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
          },
        ],
      });

      const result = await runInstanceMigrations(config);
      expect(result.instances[0]?.providerRegion).toBe("sgp");
      expect(result.instances[0]?.providerTemplate).toBe("mimo-token");
    });

    test("uses stored providerRegion instead of detecting from URL", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-stored-region");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "tp_test-key",
            ANTHROPIC_BASE_URL: "https://token-plan-sgp.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.5-pro",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "stored-region",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "stored-region"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
            providerTemplate: "mimo-token",
            providerRegion: "sgp",
          },
        ],
      });

      const result = await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_BASE_URL).toBe("https://token-plan-sgp.xiaomimimo.com/anthropic");
      expect(result.instances[0]?.providerRegion).toBe("sgp");
    });

    test("detects region from URL over stale stored providerRegion (V03)", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-url-priority");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "tp_test-key",
            ANTHROPIC_BASE_URL: "https://token-plan-ams.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.5-pro",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "url-priority",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "url-priority"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
            providerTemplate: "mimo-token",
            providerRegion: "sgp",
          },
        ],
      });

      const result = await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_BASE_URL).toBe("https://token-plan-ams.xiaomimimo.com/anthropic");
      expect(result.instances[0]?.providerRegion).toBe("ams");
    });

    test("repairs a stale providerRegion when the env already matches the URL", async () => {
      const { getProviderTemplate, resolveRegionTemplate } = await import("@/templates");
      const { needsInstanceMigration, runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-stale-region-only");
      mkdirSync(instDir, { recursive: true });

      const template = resolveRegionTemplate(defined(getProviderTemplate("mimo-token")), "ams");
      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ...template.settings.env,
            ANTHROPIC_AUTH_TOKEN: "tp_test-key",
          },
          includeCoAuthoredBy: false,
          alwaysThinkingEnabled: false,
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: getClaudeMultiVersion(),
        instances: [
          {
            name: "stale-region-only",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "stale-region-only"),
            createdAt: new Date().toISOString(),
            createdWithVersion: getClaudeMultiVersion(),
            providerTemplate: "mimo-token",
            providerRegion: "sgp",
          },
        ],
      });

      expect(needsInstanceMigration(config)).toBe(true);

      const result = await runInstanceMigrations(config);

      expect(result.instances[0]?.providerRegion).toBe("ams");
    });

    test("handles trailing slash in base URL (V01)", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-trailing-slash");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "tp_test-key",
            ANTHROPIC_BASE_URL: "https://token-plan-sgp.xiaomimimo.com/anthropic/",
            ANTHROPIC_MODEL: "mimo-v2.5-pro",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "trailing-slash",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "trailing-slash"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
          },
        ],
      });

      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_BASE_URL).toBe("https://token-plan-sgp.xiaomimimo.com/anthropic");
    });

    test("preserves base URL when region is unrecognizable (V02/V04)", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-unknown-region");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "tp_test-key",
            ANTHROPIC_BASE_URL: "https://token-plan-custom.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.5-pro",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "unknown-region",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "unknown-region"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
            providerTemplate: "mimo-token",
          },
        ],
      });

      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_BASE_URL).toBe("https://token-plan-custom.xiaomimimo.com/anthropic");
      expect(settings.env.ANTHROPIC_MODEL).toBe("mimo-v2.6-pro[1m]");
    });

    test("handles invalid stored providerRegion gracefully (V04)", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-invalid-region");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "tp_test-key",
            ANTHROPIC_BASE_URL: "https://token-plan-sgp.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.5-pro",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "invalid-region",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "invalid-region"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
            providerTemplate: "mimo-token",
            providerRegion: "us",
          },
        ],
      });

      const result = await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_BASE_URL).toBe("https://token-plan-sgp.xiaomimimo.com/anthropic");
      expect(result.instances[0]?.providerRegion).toBe("sgp");
    });

    test("preserves user-customized tunable env vars (V05)", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-tunable");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "tp_test-key",
            ANTHROPIC_BASE_URL: "https://token-plan-sgp.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.5-pro",
            MAX_OUTPUT_TOKENS: "32000",
            REASONING_EFFORT: "low",
            ENABLE_THINKING: "false",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "tunable",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "tunable"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.5.0",
          },
        ],
      });

      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("32000");
      expect(settings.env.MAX_OUTPUT_TOKENS).toBeUndefined();
      expect(settings.env.REASONING_EFFORT).toBeUndefined();
      expect(settings.env.ENABLE_THINKING).toBeUndefined();
      expect(settings.env.ANTHROPIC_MODEL).toBe("mimo-v2.6-pro[1m]");
    });

    test("template drift updates current-version instances (V11)", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      const cmDir = join(testDir, ".claude-multi");
      mkdirSync(cmDir, { recursive: true });

      const instDir = join(testDir, ".claude-fastpath-063");
      mkdirSync(instDir, { recursive: true });

      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "sk-test",
            ANTHROPIC_BASE_URL: "https://api.deepseek.com/anthropic",
            ANTHROPIC_MODEL: "deepseek-v4-pro",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.1.0",
        instances: [
          {
            name: "fastpath-063",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "fastpath-063"),
            createdAt: new Date().toISOString(),
            createdWithVersion: getClaudeMultiVersion(),
          },
        ],
      });

      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_MODEL).toBe("deepseek-flash[1m]");
    });

    test("getProviderByBaseUrl rejects unknown mimo-token region (V13)", async () => {
      const { getProviderByBaseUrl } = await import("@/templates");
      expect(getProviderByBaseUrl("https://token-plan-evil.xiaomimimo.com/anthropic")).toBeNull();
    });
  });

  describe("0.11.1 instance migration — legacy-default env refresh", () => {
    function glmConfig(instDir: string, overrides: Partial<Config> = {}): Config {
      return makeConfig({
        instanceMigrationVersion: "0.6.3",
        instances: [
          {
            name: "glm-old",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "glm-old"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.10.0",
          },
        ],
        ...overrides,
      });
    }

    test("updates GLM model slots and moves the output cap to the Claude Code variable", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-glm-legacy");
      writeGlmSettings(instDir);

      await runInstanceMigrations(glmConfig(instDir));

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_MODEL).toBe("glm-5.4[1m]");
      expect(settings.env.ANTHROPIC_DEFAULT_OPUS_MODEL).toBe("glm-5.4[1m]");
      expect(settings.env.ANTHROPIC_DEFAULT_SONNET_MODEL).toBe("glm-5.4[1m]");
      expect(settings.env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe("glm-5.3-flash[1m]");
      expect(settings.env.ANTHROPIC_SMALL_FAST_MODEL).toBeUndefined();
      expect(settings.env.CLAUDE_CODE_MAX_CONTEXT_TOKENS).toBe("1000000");
      expect(settings.env.CLAUDE_CODE_EFFORT_LEVEL).toBe("max");
      expect(settings.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
      expect(settings.env.MAX_OUTPUT_TOKENS).toBeUndefined();
      expect(settings.env.ANTHROPIC_AUTH_TOKEN).toBe("sk-glm-secret");
    });

    test("detects an untagged GLM instance when its base URL has a trailing slash", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-glm-trailing-slash");
      writeGlmSettings(instDir, { ANTHROPIC_BASE_URL: "https://api.z.ai/api/anthropic/" });

      const result = await runInstanceMigrations(glmConfig(instDir));

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_MODEL).toBe("glm-5.4[1m]");
      expect(result.instances[0]?.providerTemplate).toBe("glm");
    });

    test("always overwrites hand-edited model slots", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-glm-custom-model");
      writeGlmSettings(instDir, { ANTHROPIC_MODEL: "my-custom-glm" });

      await runInstanceMigrations(glmConfig(instDir));

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_MODEL).toBe("glm-5.4[1m]");
    });

    test("carries a custom MAX_OUTPUT_TOKENS value to the Claude Code variable", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-glm-custom-tokens");
      writeGlmSettings(instDir, { MAX_OUTPUT_TOKENS: "99000" });

      await runInstanceMigrations(glmConfig(instDir));

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("99000");
      expect(settings.env.MAX_OUTPUT_TOKENS).toBeUndefined();
    });

    test("updates legacy GLM auto-compaction and removes the old subagent model", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-glm-autocompact");
      writeGlmSettings(instDir, {
        CLAUDE_CODE_AUTO_COMPACT_WINDOW: "131072",
        CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: "75",
        CLAUDE_CODE_SUBAGENT_MODEL: "glm-5-turbo",
      });

      await runInstanceMigrations(glmConfig(instDir));

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.CLAUDE_CODE_AUTO_COMPACT_WINDOW).toBe("1000000");
      expect(settings.env.CLAUDE_AUTOCOMPACT_PCT_OVERRIDE).toBeUndefined();
      expect(settings.env.CLAUDE_CODE_SUBAGENT_MODEL).toBeUndefined();
    });

    test("skips instance with unrecognized provider without touching settings", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-unknown-prov");
      mkdirSync(instDir, { recursive: true });
      const raw = JSON.stringify({
        env: {
          ANTHROPIC_AUTH_TOKEN: "sk-test",
          ANTHROPIC_BASE_URL: "https://custom.api.com/anthropic",
          ANTHROPIC_MODEL: "custom-model",
        },
      });
      writeFileSync(join(instDir, "settings.json"), raw);

      const config = makeConfig({
        instanceMigrationVersion: "0.6.3",
        instances: [
          {
            name: "unknown-prov",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "unknown-prov"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.10.0",
          },
        ],
      });

      await runInstanceMigrations(config);

      expect(readFileSync(join(instDir, "settings.json"), "utf-8")).toBe(raw);
    });

    test("template drift still updates instances created with the current version", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-glm-fastpath");
      writeGlmSettings(instDir);

      const config = makeConfig({
        instanceMigrationVersion: "0.6.3",
        instances: [
          {
            name: "glm-fastpath",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "glm-fastpath"),
            createdAt: new Date().toISOString(),
            createdWithVersion: getClaudeMultiVersion(),
          },
        ],
      });

      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_MODEL).toBe("glm-5.4[1m]");
      expect(settings.env.ANTHROPIC_DEFAULT_FABLE_MODEL).toBe("glm-5.4[1m]");
      expect(settings.env.CLAUDE_CODE_ALWAYS_ENABLE_EFFORT).toBe("1");
      expect(settings.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
      expect(settings.env.MAX_OUTPUT_TOKENS).toBeUndefined();
    });

    test("runs when stored instanceMigrationVersion is 0.11.0 and stamps current", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-glm-stored-0110");
      writeGlmSettings(instDir);

      const config = makeConfig({
        instanceMigrationVersion: "0.11.0",
        instances: [
          {
            name: "glm-stored-0110",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "glm-stored-0110"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.11.0",
          },
        ],
      });

      const result = await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_MODEL).toBe("glm-5.4[1m]");
      expect(settings.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
      expect(settings.env.MAX_OUTPUT_TOKENS).toBeUndefined();
      expect(result.instanceMigrationVersion).toBe(getClaudeMultiVersion());
    });

    test("syncs missing structural template vars even when stored version is current", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-glm-current");
      writeGlmSettings(instDir, {
        ANTHROPIC_MODEL: "glm-5.4[1m]",
        ANTHROPIC_DEFAULT_OPUS_MODEL: "glm-5.4[1m]",
        ANTHROPIC_DEFAULT_SONNET_MODEL: "glm-5.4[1m]",
        MAX_OUTPUT_TOKENS: "128000",
      });

      const config = makeConfig({
        instanceMigrationVersion: getClaudeMultiVersion(),
        instances: [
          {
            name: "glm-current",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "glm-current"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.10.0",
          },
        ],
      });

      const result = await runInstanceMigrations(config);

      expect(result.instanceMigrationVersion).toBe(getClaudeMultiVersion());
      expect(existsSync(join(testDir, ".claude-multi", "backups"))).toBe(true);
      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_MODEL).toBe("glm-5.4[1m]");
      expect(settings.env.ANTHROPIC_DEFAULT_FABLE_MODEL).toBe("glm-5.4[1m]");
      expect(settings.env.CLAUDE_CODE_ALWAYS_ENABLE_EFFORT).toBe("1");
      expect(settings.env.API_TIMEOUT_MS).toBe("3000000");
    });

    test("is idempotent — a second run does not rewrite settings", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-glm-idempotent");
      writeGlmSettings(instDir);

      const config = glmConfig(instDir);
      await runInstanceMigrations(config);
      const settingsFile = join(instDir, "settings.json");
      const afterFirst = readFileSync(settingsFile, "utf-8");
      const past = new Date(Date.now() - 60_000);
      utimesSync(settingsFile, past, past);

      config.instanceMigrationVersion = "0.6.3";
      await runInstanceMigrations(config);

      expect(readFileSync(settingsFile, "utf-8")).toBe(afterFirst);
      expect(statSync(settingsFile).mtimeMs).toBe(past.getTime());
    });

    test("backup holds the pre-migration settings", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-glm-backup");
      writeGlmSettings(instDir);

      await runInstanceMigrations(glmConfig(instDir));

      const backupsRoot = join(testDir, ".claude-multi", "backups");
      const entries = readdirSync(backupsRoot);
      expect(entries.length).toBeGreaterThan(0);
      const backupSettings = JSON.parse(
        readFileSync(join(backupsRoot, defined(entries[0]), "instances", "glm-old", "settings.json"), "utf-8"),
      );
      expect(backupSettings.env.ANTHROPIC_MODEL).toBe("glm-5.2[1m]");
      expect(backupSettings.env.MAX_OUTPUT_TOKENS).toBe("64000");
    });

    test("regional provider: mimo-token SGP URL preserved, models updated, region backfilled", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-mimo-token-sgp");
      mkdirSync(instDir, { recursive: true });
      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "tp_sgp-key",
            ANTHROPIC_BASE_URL: "https://token-plan-sgp.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.5-pro",
            MAX_OUTPUT_TOKENS: "32000",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.6.3",
        instances: [
          {
            name: "mimo-sgp",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "mimo-sgp"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.10.0",
          },
        ],
      });

      const result = await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_BASE_URL).toBe("https://token-plan-sgp.xiaomimimo.com/anthropic");
      expect(settings.env.ANTHROPIC_MODEL).toBe("mimo-v2.6-pro[1m]");
      expect(settings.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("32000");
      expect(settings.env.MAX_OUTPUT_TOKENS).toBeUndefined();
      expect(result.instances[0]?.providerRegion).toBe("sgp");
      expect(result.instances[0]?.providerTemplate).toBe("mimo-token");
    });

    test("does not touch other providers' tunables", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-kimi-tunables");
      mkdirSync(instDir, { recursive: true });
      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "sk-kimi",
            ANTHROPIC_BASE_URL: "https://api.moonshot.ai/anthropic",
            ANTHROPIC_MODEL: "kimi-k2.5",
            MAX_OUTPUT_TOKENS: "32000",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: "0.6.3",
        instances: [
          {
            name: "kimi-tunables",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "kimi-tunables"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.10.0",
          },
        ],
      });

      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("32000");
      expect(settings.env.MAX_OUTPUT_TOKENS).toBeUndefined();
      expect(settings.env.ANTHROPIC_MODEL).toBe("kimi-k3.1-pro[1m]");
    });

    test("does not stamp down over a stored newer version", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });

      const config = makeConfig({
        instanceMigrationVersion: "99.0.0",
        instances: [],
      });

      const result = await runInstanceMigrations(config);
      expect(result.instanceMigrationVersion).toBe("99.0.0");
    });

    test("syncs a changed provider template even when no versioned migration is pending", async () => {
      const { runInstanceMigrations, needsInstanceMigration } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-minimax-template-drift");
      mkdirSync(instDir, { recursive: true });
      writeFileSync(
        join(instDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "sk-minimax",
            ANTHROPIC_BASE_URL: "https://api.minimax.io/anthropic",
            ANTHROPIC_MODEL: "MiniMax-M2",
            ANTHROPIC_SMALL_FAST_MODEL: "MiniMax-M2",
            MAX_OUTPUT_TOKENS: "64000",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: getClaudeMultiVersion(),
        instances: [
          {
            name: "minimax-template-drift",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "minimax-template-drift"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.11.0",
          },
        ],
      });

      expect(needsInstanceMigration(config)).toBe(true);
      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_MODEL).toBe("MiniMax-M4[1m]");
      expect(settings.env.ANTHROPIC_DEFAULT_FABLE_MODEL).toBe("MiniMax-M4[1m]");
      expect(settings.env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe("MiniMax-M3.1-Flash[1m]");
      expect(settings.env.CLAUDE_CODE_SUBAGENT_MODEL).toBe("MiniMax-M3.1-Flash[1m]");
      expect(settings.env.CLAUDE_CODE_ALWAYS_ENABLE_EFFORT).toBe("1");
      expect(settings.env.ANTHROPIC_SMALL_FAST_MODEL).toBeUndefined();
      expect(settings.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
      expect(settings.env.MAX_OUTPUT_TOKENS).toBeUndefined();
    });
  });

  describe("0.12.0 migration entry — provider env sync", () => {
    function glmConfig(instDir: string, overrides: Partial<Config> = {}): Config {
      return makeConfig({
        instanceMigrationVersion: "0.11.1",
        instances: [
          {
            name: "glm-old",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "glm-old"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.11.0",
          },
        ],
        ...overrides,
      });
    }

    test("syncs the GLM slots to the current template and retires the old output key", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-glm-sonnet-flash");
      writeGlmSettings(instDir, {
        ANTHROPIC_MODEL: "glm-5.3[1m]",
        ANTHROPIC_DEFAULT_OPUS_MODEL: "glm-5.3[1m]",
        ANTHROPIC_DEFAULT_SONNET_MODEL: "glm-5.3[1m]",
        ANTHROPIC_SMALL_FAST_MODEL: "glm-5-turbo",
        MAX_OUTPUT_TOKENS: "128000",
      });

      await runInstanceMigrations(glmConfig(instDir));

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_DEFAULT_SONNET_MODEL).toBe("glm-5.4[1m]");
      expect(settings.env.ANTHROPIC_MODEL).toBe("glm-5.4[1m]");
      expect(settings.env.ANTHROPIC_DEFAULT_OPUS_MODEL).toBe("glm-5.4[1m]");
      expect(settings.env.ANTHROPIC_DEFAULT_FABLE_MODEL).toBe("glm-5.4[1m]");
      expect(settings.env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe("glm-5.3-flash[1m]");
      expect(settings.env.CLAUDE_CODE_MAX_CONTEXT_TOKENS).toBe("1000000");
      expect(settings.env.CLAUDE_CODE_EFFORT_LEVEL).toBe("max");
      expect(settings.env.CLAUDE_CODE_ALWAYS_ENABLE_EFFORT).toBe("1");
      expect(settings.env.ANTHROPIC_SMALL_FAST_MODEL).toBeUndefined();
      expect(settings.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe("128000");
      expect(settings.env.MAX_OUTPUT_TOKENS).toBeUndefined();
      expect(settings.env.ANTHROPIC_AUTH_TOKEN).toBe("sk-glm-secret");
    });

    test("migrates legacy GLM effort level 'high' to 'max' while preserving custom values", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const legacyDir = join(testDir, ".claude-glm-legacy-effort");
      writeGlmSettings(legacyDir, {
        ANTHROPIC_MODEL: "glm-5.3[1m]",
        CLAUDE_CODE_EFFORT_LEVEL: "high",
      });

      const customDir = join(testDir, ".claude-glm-custom-effort");
      writeGlmSettings(customDir, {
        ANTHROPIC_MODEL: "glm-5.3[1m]",
        CLAUDE_CODE_EFFORT_LEVEL: "medium",
      });

      const config = makeConfig({
        instanceMigrationVersion: getClaudeMultiVersion(),
        instances: [
          {
            name: "glm-legacy-effort",
            configDir: legacyDir,
            binaryPath: join(testDir, "bin", "glm-legacy-effort"),
            createdAt: new Date().toISOString(),
            createdWithVersion: getClaudeMultiVersion(),
            providerTemplate: "glm",
          },
          {
            name: "glm-custom-effort",
            configDir: customDir,
            binaryPath: join(testDir, "bin", "glm-custom-effort"),
            createdAt: new Date().toISOString(),
            createdWithVersion: getClaudeMultiVersion(),
            providerTemplate: "glm",
          },
        ],
      });

      await runInstanceMigrations(config);

      const legacySettings = JSON.parse(readFileSync(join(legacyDir, "settings.json"), "utf-8"));
      expect(legacySettings.env.ANTHROPIC_MODEL).toBe("glm-5.4[1m]");
      expect(legacySettings.env.CLAUDE_CODE_EFFORT_LEVEL).toBe("max");
      expect(legacySettings.env.CLAUDE_CODE_MAX_CONTEXT_TOKENS).toBe("1000000");

      const customSettings = JSON.parse(readFileSync(join(customDir, "settings.json"), "utf-8"));
      expect(customSettings.env.ANTHROPIC_MODEL).toBe("glm-5.4[1m]");
      expect(customSettings.env.CLAUDE_CODE_EFFORT_LEVEL).toBe("medium");
      expect(customSettings.env.CLAUDE_CODE_MAX_CONTEXT_TOKENS).toBe("1000000");
    });

    test("preserves highspeed/ultraspeed templates and regions when migrating untagged instances", async () => {
      const { runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });

      const kimiFastDir = join(testDir, ".claude-kimi-fast");
      mkdirSync(kimiFastDir, { recursive: true });
      writeFileSync(
        join(kimiFastDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "sk-kimi-fast",
            ANTHROPIC_BASE_URL: "https://api.moonshot.ai/anthropic",
            ANTHROPIC_MODEL: "kimi-k3.1-pro-highspeed[1m]",
          },
        }),
      );

      const mimoTokenUltraDir = join(testDir, ".claude-mimo-token-ultra");
      mkdirSync(mimoTokenUltraDir, { recursive: true });
      writeFileSync(
        join(mimoTokenUltraDir, "settings.json"),
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "tp_ultra-key",
            ANTHROPIC_BASE_URL: "https://token-plan-sgp.xiaomimimo.com/anthropic",
            ANTHROPIC_MODEL: "mimo-v2.6-pro-ultraspeed[1m]",
          },
        }),
      );

      const config = makeConfig({
        instanceMigrationVersion: getClaudeMultiVersion(),
        instances: [
          {
            name: "kimi-fast",
            configDir: kimiFastDir,
            binaryPath: join(testDir, "bin", "kimi-fast"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.13.0",
          },
          {
            name: "mimo-token-ultra",
            configDir: mimoTokenUltraDir,
            binaryPath: join(testDir, "bin", "mimo-token-ultra"),
            createdAt: new Date().toISOString(),
            createdWithVersion: "0.13.0",
          },
        ],
      });

      const result = await runInstanceMigrations(config);

      expect(result.instances[0]?.providerTemplate).toBe("kimi-highspeed");
      const kimiSettings = JSON.parse(readFileSync(join(kimiFastDir, "settings.json"), "utf-8"));
      expect(kimiSettings.env.ANTHROPIC_MODEL).toBe("kimi-k3.1-pro-highspeed[1m]");
      expect(kimiSettings.env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe("kimi-k3.1-pro[1m]");

      expect(result.instances[1]?.providerTemplate).toBe("mimo-token-ultraspeed");
      expect(result.instances[1]?.providerRegion).toBe("sgp");
      const mimoSettings = JSON.parse(readFileSync(join(mimoTokenUltraDir, "settings.json"), "utf-8"));
      expect(mimoSettings.env.ANTHROPIC_BASE_URL).toBe("https://token-plan-sgp.xiaomimimo.com/anthropic");
      expect(mimoSettings.env.ANTHROPIC_MODEL).toBe("mimo-v2.6-pro-ultraspeed[1m]");
      expect(mimoSettings.env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe("mimo-v2.6-flash[1m]");
    });

    test("fills an absent sonnet slot with the current template even for current-version instances", async () => {
      const { needsInstanceMigration, runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-glm-missing-sonnet");
      writeGlmSettings(instDir, {
        ANTHROPIC_MODEL: "glm-5.4[1m]",
        ANTHROPIC_DEFAULT_OPUS_MODEL: "glm-5.4[1m]",
        ANTHROPIC_SMALL_FAST_MODEL: "glm-5-turbo",
        MAX_OUTPUT_TOKENS: "128000",
        API_TIMEOUT_MS: "3000000",
        ENABLE_THINKING: "true",
        REASONING_EFFORT: "high",
        MAX_THINKING_TOKENS: "8000",
        ENABLE_STREAMING: "true",
      });

      const config = makeConfig({
        instanceMigrationVersion: getClaudeMultiVersion(),
        instances: [
          {
            name: "glm-missing-sonnet",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "glm-missing-sonnet"),
            createdAt: new Date().toISOString(),
            createdWithVersion: getClaudeMultiVersion(),
          },
        ],
      });

      expect(needsInstanceMigration(config)).toBe(true);

      await runInstanceMigrations(config);

      const settings = JSON.parse(readFileSync(join(instDir, "settings.json"), "utf-8"));
      expect(settings.env.ANTHROPIC_DEFAULT_SONNET_MODEL).toBe("glm-5.4[1m]");
    });

    test("fast path skips the migration when instance already matches the current template", async () => {
      const { needsInstanceMigration, runInstanceMigrations } = await import("@/migration");

      mkdirSync(join(testDir, ".claude-multi"), { recursive: true });
      const instDir = join(testDir, ".claude-glm-current-fastpath");
      mkdirSync(instDir, { recursive: true });
      const settingsFile = join(instDir, "settings.json");
      writeFileSync(
        settingsFile,
        JSON.stringify({
          env: {
            ANTHROPIC_AUTH_TOKEN: "sk-glm-secret",
            ANTHROPIC_BASE_URL: "https://api.z.ai/api/anthropic",
            ANTHROPIC_MODEL: "glm-5.4[1m]",
            ANTHROPIC_DEFAULT_OPUS_MODEL: "glm-5.4[1m]",
            ANTHROPIC_DEFAULT_SONNET_MODEL: "glm-5.4[1m]",
            ANTHROPIC_DEFAULT_FABLE_MODEL: "glm-5.4[1m]",
            ANTHROPIC_DEFAULT_HAIKU_MODEL: "glm-5.3-flash[1m]",
            API_TIMEOUT_MS: "3000000",
            CLAUDE_CODE_MAX_CONTEXT_TOKENS: "1000000",
            CLAUDE_CODE_AUTO_COMPACT_WINDOW: "1000000",
            CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
            CLAUDE_CODE_EFFORT_LEVEL: "max",
            CLAUDE_CODE_ALWAYS_ENABLE_EFFORT: "1",
            MAX_THINKING_TOKENS: "8000",
            CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
          },
          includeCoAuthoredBy: false,
          alwaysThinkingEnabled: false,
        }),
      );
      const before = readFileSync(settingsFile, "utf-8");

      const config = makeConfig({
        instanceMigrationVersion: getClaudeMultiVersion(),
        instances: [
          {
            name: "glm-current-fastpath",
            configDir: instDir,
            binaryPath: join(testDir, "bin", "glm-current-fastpath"),
            createdAt: new Date().toISOString(),
            createdWithVersion: getClaudeMultiVersion(),
          },
        ],
      });

      expect(needsInstanceMigration(config)).toBe(false);

      const result = await runInstanceMigrations(config);

      expect(result.instanceMigrationVersion).toBe(getClaudeMultiVersion());
      expect(readFileSync(settingsFile, "utf-8")).toBe(before);
    });
  });
});
