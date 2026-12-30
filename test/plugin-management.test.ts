import { describe, test, expect, beforeAll, afterAll, beforeEach, afterEach, spyOn } from "bun:test";
import * as fs from "node:fs";
import {
  chmodSync,
  mkdtempSync,
  rmSync,
  existsSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
  readFileSync,
  symlinkSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  setTestDefaultClaudeDir,
  clearTestDefaultClaudeDir,
  listDefaultPlugins,
  copySinglePlugin,
  copySelectedPlugins,
  removeSinglePlugin,
  isPluginsSymlinked,
  getMcpServersFromPlugins,
  getInstanceMcpServers,
  detectMcpCollisions,
  scanPluginsFromDir,
} from "@/config";
import { ErrorCode } from "@/errors";
import { defined } from "./test-utils";

const MKT = "plugins/marketplaces/claude-plugins-official";

function createMockPlugin(
  baseDir: string,
  category: "plugins" | "external_plugins",
  name: string,
  opts: { hasMcp?: boolean; mcpFormat?: "flat" | "nested"; hasPluginJson?: boolean } = {},
) {
  const dir = join(baseDir, MKT, category, name);
  mkdirSync(dir, { recursive: true });

  if (opts.hasPluginJson !== false) {
    const metaDir = join(dir, ".claude-plugin");
    mkdirSync(metaDir, { recursive: true });
    writeFileSync(join(metaDir, "plugin.json"), JSON.stringify({ name, description: `Test ${name} plugin` }));
  }

  if (opts.hasMcp) {
    if (opts.mcpFormat === "nested") {
      writeFileSync(
        join(dir, ".mcp.json"),
        JSON.stringify({
          mcpServers: {
            [name]: { command: "bun", args: ["run", name] },
          },
        }),
      );
    } else {
      writeFileSync(
        join(dir, ".mcp.json"),
        JSON.stringify({
          [name]: { command: "npx", args: ["-y", name] },
        }),
      );
    }
  }

  writeFileSync(join(dir, "README.md"), `# ${name}`);
  return dir;
}

describe("Plugin Management", () => {
  let baseDir: string;
  let defaultDir: string;
  let instanceDir: string;

  beforeAll(() => {
    baseDir = mkdtempSync(join(tmpdir(), "plugin-test-"));
    defaultDir = join(baseDir, "default");
    instanceDir = join(baseDir, "instance");
    mkdirSync(defaultDir, { recursive: true });
    mkdirSync(instanceDir, { recursive: true });
    setTestDefaultClaudeDir(defaultDir);
  });

  afterAll(() => {
    clearTestDefaultClaudeDir();
    try {
      rmSync(baseDir, { recursive: true, force: true });
    } catch {}
  });

  describe("scanPluginsFromDir", () => {
    test("scans internal and external plugins", () => {
      createMockPlugin(defaultDir, "plugins", "my-internal");
      createMockPlugin(defaultDir, "external_plugins", "my-external", { hasMcp: true });

      const plugins = scanPluginsFromDir(defaultDir);
      expect(plugins.length).toBe(2);

      const internal = plugins.find((p) => p.id === "my-internal");
      expect(internal).toBeDefined();
      expect(defined(internal).category).toBe("internal");
      expect(defined(internal).hasMcp).toBe(false);

      const external = plugins.find((p) => p.id === "my-external");
      expect(external).toBeDefined();
      expect(defined(external).category).toBe("external");
      expect(defined(external).hasMcp).toBe(true);
      expect(defined(external).mcpServerNames).toEqual(["my-external"]);
    });

    test("handles plugins without plugin.json (LSP-style)", () => {
      createMockPlugin(defaultDir, "plugins", "lsp-plugin", { hasPluginJson: false });

      const plugins = scanPluginsFromDir(defaultDir);
      const lsp = plugins.find((p) => p.id === "lsp-plugin");
      expect(lsp).toBeDefined();
      expect(defined(lsp).name).toBe("lsp-plugin");
    });

    test("handles both .mcp.json formats", () => {
      createMockPlugin(defaultDir, "external_plugins", "flat-mcp", {
        hasMcp: true,
        mcpFormat: "flat",
      });
      createMockPlugin(defaultDir, "external_plugins", "nested-mcp", {
        hasMcp: true,
        mcpFormat: "nested",
      });

      const plugins = listDefaultPlugins();
      const flat = plugins.find((p) => p.id === "flat-mcp");
      const nested = plugins.find((p) => p.id === "nested-mcp");

      expect(defined(flat).mcpServerNames).toEqual(["flat-mcp"]);
      expect(defined(nested).mcpServerNames).toEqual(["nested-mcp"]);
    });

    test("returns empty array for non-existent directory", () => {
      const plugins = scanPluginsFromDir(join(baseDir, "nonexistent"));
      expect(plugins).toEqual([]);
    });

    test("respects enabledPlugins in settings.json", () => {
      writeFileSync(
        join(defaultDir, "settings.json"),
        JSON.stringify({
          enabledPlugins: {
            "flat-mcp@claude-plugins-official": true,
            "nested-mcp@claude-plugins-official": false,
          },
        }),
      );

      const plugins = listDefaultPlugins();
      const flat = plugins.find((p) => p.id === "flat-mcp");
      const nested = plugins.find((p) => p.id === "nested-mcp");

      expect(defined(flat).enabled).toBe(true);
      expect(defined(nested).enabled).toBe(false);
    });
  });

  describe("copySinglePlugin", () => {
    test("copies a plugin from default to instance", async () => {
      writeFileSync(join(instanceDir, "settings.json"), "{}");

      await copySinglePlugin(instanceDir, "flat-mcp", "external");

      const target = join(instanceDir, MKT, "external_plugins", "flat-mcp");
      expect(existsSync(target)).toBe(true);
      expect(existsSync(join(target, "README.md"))).toBe(true);
      expect(existsSync(join(target, ".mcp.json"))).toBe(true);
    });

    test("updates installed_plugins.json after copy", () => {
      const ipFile = join(instanceDir, "plugins", "installed_plugins.json");
      expect(existsSync(ipFile)).toBe(true);

      const data = JSON.parse(readFileSync(ipFile, "utf-8"));
      expect(data.version).toBe(2);
      expect(data.plugins["flat-mcp@claude-plugins-official"]).toBeDefined();
    });

    test("throws for non-existent plugin", async () => {
      try {
        await copySinglePlugin(instanceDir, "nonexistent-plugin", "external");
        expect.unreachable("Should have thrown");
      } catch (err) {
        expect((err as Error).message).toContain("not found");
      }
    });
  });

  describe("copySelectedPlugins", () => {
    test("throws for symlinked instance", async () => {
      const linkedInstance = join(baseDir, "linked-instance");
      mkdirSync(join(linkedInstance), { recursive: true });
      mkdirSync(join(defaultDir, "plugins"), { recursive: true });
      symlinkSync(join(defaultDir, "plugins"), join(linkedInstance, "plugins"), "junction");

      expect(isPluginsSymlinked(linkedInstance)).toBe(true);
      const copy = copySelectedPlugins(linkedInstance, [{ id: "flat-mcp", category: "external" }]);
      await expect(copy).rejects.toMatchObject({ code: ErrorCode.SYMLINK_CONFLICT });
      expect(existsSync(join(defaultDir, MKT, "external_plugins", "flat-mcp", "README.md"))).toBe(true);
    });

    test("throws on empty selection", async () => {
      try {
        await copySelectedPlugins(instanceDir, []);
        expect.unreachable("Should have thrown");
      } catch (err) {
        expect((err as Error).message).toContain("at least one");
      }
    });

    test("rolls back on partial failure", async () => {
      const rbBase = mkdtempSync(join(tmpdir(), "rollback-"));
      const rbDefault = join(rbBase, "default");
      const freshInstance = join(rbBase, "instance");
      mkdirSync(rbDefault, { recursive: true });
      mkdirSync(freshInstance, { recursive: true });
      writeFileSync(join(freshInstance, "settings.json"), "{}");

      createMockPlugin(rbDefault, "external_plugins", "good-plugin");

      setTestDefaultClaudeDir(rbDefault);

      try {
        await copySelectedPlugins(freshInstance, [
          { id: "good-plugin", category: "external" },
          { id: "nonexistent-xyz", category: "external" },
        ]);
        expect.unreachable("Should have thrown");
      } catch (err) {
        expect((err as Error).message).toContain("not found");
      }

      setTestDefaultClaudeDir(defaultDir);
      try {
        rmSync(rbBase, { recursive: true, force: true });
      } catch {}
    });
  });

  describe("removeSinglePlugin", () => {
    test("removes a plugin from instance", async () => {
      await removeSinglePlugin(instanceDir, "flat-mcp", "external");

      const target = join(instanceDir, MKT, "external_plugins", "flat-mcp");
      expect(existsSync(target)).toBe(false);

      const ipFile = join(instanceDir, "plugins", "installed_plugins.json");
      if (existsSync(ipFile)) {
        const data = JSON.parse(readFileSync(ipFile, "utf-8"));
        expect(data.plugins["flat-mcp@claude-plugins-official"]).toBeUndefined();
      }
    });

    test("throws for non-existent plugin", async () => {
      try {
        await removeSinglePlugin(instanceDir, "nonexistent-plugin", "external");
        expect.unreachable("Should have thrown");
      } catch (err) {
        expect((err as Error).message).toContain("not found");
      }
    });
  });

  describe("MCP helpers", () => {
    test("getMcpServersFromPlugins reads .mcp.json files", () => {
      const mcpDir = join(baseDir, "mcp-test");
      const mcpPluginDir = join(mcpDir, MKT, "external_plugins", "test-mcp");
      mkdirSync(mcpPluginDir, { recursive: true });
      writeFileSync(
        join(mcpPluginDir, ".mcp.json"),
        JSON.stringify({ "test-server": { command: "npx", args: ["test"] } }),
      );

      const servers = getMcpServersFromPlugins(mcpDir);
      expect(servers["test-server"]).toBeDefined();
      expect(defined(servers["test-server"]).command).toBe("npx");

      try {
        rmSync(mcpDir, { recursive: true, force: true });
      } catch {}
    });

    test("getInstanceMcpServers returns combined view", async () => {
      const combinedDir = join(baseDir, "combined-test");
      mkdirSync(join(combinedDir, MKT, "external_plugins", "combo-mcp"), { recursive: true });
      writeFileSync(
        join(combinedDir, MKT, "external_plugins", "combo-mcp", ".mcp.json"),
        JSON.stringify({ "plugin-server": { command: "npx", args: ["plugin"] } }),
      );
      writeFileSync(
        join(combinedDir, "settings.json"),
        JSON.stringify({
          mcpServers: { "custom-server": { type: "http", url: "http://localhost:3000" } },
        }),
      );

      const result = await getInstanceMcpServers(combinedDir);
      expect(result.fromPlugins["plugin-server"]).toBeDefined();
      expect(result.fromUser["custom-server"]).toBeDefined();
      expect(result.all["plugin-server"]).toBeDefined();
      expect(result.all["custom-server"]).toBeDefined();

      try {
        rmSync(combinedDir, { recursive: true, force: true });
      } catch {}
    });
  });

  describe("detectMcpCollisions", () => {
    test("detects server name collisions", () => {
      const targetDir = join(baseDir, "collision-target");
      mkdirSync(join(targetDir, MKT, "external_plugins", "existing"), { recursive: true });
      writeFileSync(
        join(targetDir, MKT, "external_plugins", "existing", ".mcp.json"),
        JSON.stringify({ "shared-name": { command: "existing" } }),
      );

      createMockPlugin(defaultDir, "external_plugins", "new-plugin", { hasMcp: true });
      writeFileSync(
        join(defaultDir, MKT, "external_plugins", "new-plugin", ".mcp.json"),
        JSON.stringify({ "shared-name": { command: "new" } }),
      );

      const collisions = detectMcpCollisions(targetDir, ["new-plugin"]);
      expect(collisions.length).toBe(1);
      expect(defined(collisions[0]).serverName).toBe("shared-name");

      try {
        rmSync(targetDir, { recursive: true, force: true });
      } catch {}
    });

    test("returns empty when no collisions", () => {
      const collisions = detectMcpCollisions(instanceDir, ["flat-mcp"]);
      expect(collisions.length).toBe(0);
    });
  });

  describe("Atomic writes", () => {
    test("writeClaudeSettings produces valid JSON", async () => {
      const { writeClaudeSettings, readClaudeSettings } = await import("@/config");
      const testDir = join(baseDir, "atomic-test");
      mkdirSync(testDir, { recursive: true });

      const settings = { enabledPlugins: { test: true }, custom: "data" };
      await writeClaudeSettings(testDir, settings);

      const read = await readClaudeSettings(testDir);
      expect(defined(read).enabledPlugins).toEqual({ test: true });
      expect(read).toHaveProperty("custom", "data");

      const raw = readFileSync(join(testDir, "settings.json"), "utf-8");
      expect(() => JSON.parse(raw) as unknown).not.toThrow();

      try {
        rmSync(testDir, { recursive: true, force: true });
      } catch {}
    });
  });
});

describe("Plugin install safety", () => {
  let baseDir: string;
  let defaultDir: string;
  let instanceDir: string;

  beforeEach(() => {
    baseDir = mkdtempSync(join(tmpdir(), "plugin-safety-"));
    defaultDir = join(baseDir, "default");
    instanceDir = join(baseDir, "instance");
    mkdirSync(defaultDir, { recursive: true });
    mkdirSync(instanceDir, { recursive: true });
    setTestDefaultClaudeDir(defaultDir);
  });

  afterEach(() => {
    clearTestDefaultClaudeDir();
    rmSync(baseDir, { recursive: true, force: true });
  });

  const external = (id: string) => ({ id, category: "external" as const });
  const installedDir = (id: string) => join(instanceDir, MKT, "external_plugins", id);
  const registryPath = () => join(instanceDir, "plugins", "installed_plugins.json");
  const readRegistry = () =>
    JSON.parse(readFileSync(registryPath(), "utf-8")) as { plugins: Record<string, Array<{ scope: string }>> };
  const registered = (id: string) => readRegistry().plugins[`${id}@claude-plugins-official`];

  function addPlugin(id: string): string {
    return createMockPlugin(defaultDir, "external_plugins", id);
  }

  function breakPlugin(id: string): void {
    const source = join(defaultDir, MKT, "external_plugins", id);
    symlinkSync(join(baseDir, "missing"), join(source, "dangling"), "junction");
  }

  test("rollback removes only the plugins this run installed", async () => {
    for (const id of ["kept", "fresh", "broken"]) addPlugin(id);
    breakPlugin("broken");
    await copySinglePlugin(instanceDir, "kept", "external");

    const copy = copySelectedPlugins(instanceDir, [external("kept"), external("fresh"), external("broken")]);
    await expect(copy).rejects.toMatchObject({
      code: ErrorCode.PLUGIN_INSTALL_FAILED,
      message: expect.stringContaining("rolled back 1 plugin(s)"),
    });

    expect(existsSync(installedDir("kept"))).toBe(true);
    expect(registered("kept")).toHaveLength(1);
    expect(existsSync(installedDir("fresh"))).toBe(false);
    expect(registered("fresh")).toBeUndefined();
    expect(existsSync(installedDir("broken"))).toBe(false);
  });

  test("a failed reinstall leaves the installed copy untouched", async () => {
    addPlugin("kept");
    await copySinglePlugin(instanceDir, "kept", "external");
    writeFileSync(join(installedDir("kept"), "local.txt"), "mine");
    breakPlugin("kept");

    const copy = copySelectedPlugins(instanceDir, [external("kept")]);
    await expect(copy).rejects.toMatchObject({ code: ErrorCode.PLUGIN_INSTALL_FAILED });

    expect(readFileSync(join(installedDir("kept"), "local.txt"), "utf-8")).toBe("mine");
    expect(registered("kept")).toHaveLength(1);
    expect(listDefaultPlugins().map((p) => p.id)).toEqual(["kept"]);
    expect(scanPluginsFromDir(instanceDir).map((p) => p.id)).toEqual(["kept"]);
  });

  test.skipIf(process.platform === "win32")("a failed registration restores the previous copy", async () => {
    addPlugin("kept");
    await copySinglePlugin(instanceDir, "kept", "external");
    writeFileSync(join(installedDir("kept"), "local.txt"), "mine");
    const pluginsDir = join(instanceDir, "plugins");
    chmodSync(pluginsDir, 0o500);

    try {
      await expect(copySinglePlugin(instanceDir, "kept", "external")).rejects.toThrow();
    } finally {
      chmodSync(pluginsDir, 0o700);
    }

    expect(readFileSync(join(installedDir("kept"), "local.txt"), "utf-8")).toBe("mine");
    expect(readdirSync(join(installedDir("kept"), ".."))).toEqual(["kept"]);
  });

  test("a failed rename during reinstall leaves no staging folder behind", async () => {
    addPlugin("kept");
    await copySinglePlugin(instanceDir, "kept", "external");
    writeFileSync(join(installedDir("kept"), "local.txt"), "mine");
    const rename = fs.renameSync;
    const spy = spyOn(fs, "renameSync").mockImplementation((from, to) => {
      if (String(to).endsWith(".previous")) throw new Error("rename refused");
      rename(from, to);
    });

    try {
      await expect(copySinglePlugin(instanceDir, "kept", "external")).rejects.toThrow("rename refused");
    } finally {
      spy.mockRestore();
    }

    expect(readFileSync(join(installedDir("kept"), "local.txt"), "utf-8")).toBe("mine");
    expect(readdirSync(join(installedDir("kept"), ".."))).toEqual(["kept"]);
  });

  test("reinstalling replaces the entry for the same scope", async () => {
    addPlugin("again");
    mkdirSync(join(instanceDir, "plugins"), { recursive: true });
    const projectEntry = { scope: "project", projectPath: "/work" };
    writeFileSync(
      registryPath(),
      JSON.stringify({ version: 2, plugins: { "again@claude-plugins-official": [projectEntry] } }),
    );

    await copySinglePlugin(instanceDir, "again", "external");
    await copySinglePlugin(instanceDir, "again", "external");

    expect(defined(registered("again")).map((entry) => entry.scope)).toEqual(["project", "user"]);
  });

  describe.each(["{broken", "[]"])("with installed_plugins.json set to %s", (content) => {
    const corrupted = () => ({
      code: ErrorCode.CONFIG_CORRUPTED,
      message: expect.stringContaining(registryPath()),
    });

    beforeEach(() => {
      addPlugin("any");
      mkdirSync(join(instanceDir, "plugins"), { recursive: true });
      writeFileSync(registryPath(), content);
    });

    test("install fails without touching the instance", async () => {
      await expect(copySinglePlugin(instanceDir, "any", "external")).rejects.toMatchObject(corrupted());
      await expect(copySelectedPlugins(instanceDir, [external("any")])).rejects.toMatchObject(corrupted());

      expect(readFileSync(registryPath(), "utf-8")).toBe(content);
      expect(existsSync(installedDir("any"))).toBe(false);
    });

    test("removal fails without touching the plugin", async () => {
      createMockPlugin(instanceDir, "external_plugins", "any");

      await expect(removeSinglePlugin(instanceDir, "any", "external")).rejects.toMatchObject(corrupted());

      expect(readFileSync(registryPath(), "utf-8")).toBe(content);
      expect(existsSync(installedDir("any"))).toBe(true);
    });
  });
});
