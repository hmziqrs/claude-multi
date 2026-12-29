import { describe, expect, it } from "bun:test";
import { fixtureInstance } from "./support";
import { findMcpProblem, type PluginInfo } from "@/config";
import { McpServerType, PluginCategory, SyncMode } from "@/constants";
import { buildMenuOptions, summarizeIssues } from "@/ink/menu";
import { applySyncChoice, buildSyncOptions } from "@/ink/screens/auto-sync/options";
import { buildActionOptions, runInstanceAction } from "@/ink/screens/instance-info/actions";
import { mergeMcpSources, parseServerConfig } from "@/ink/screens/mcp/sources";
import { pickablePlugins } from "@/ink/screens/plugins/actions";

const instance = fixtureInstance("work", "/home/example");

function plugin(id: string, enabled: boolean): PluginInfo {
  return { id, name: id, description: "", category: PluginCategory.External, hasMcp: false, enabled, isSymlink: false };
}

describe("main menu", () => {
  it("shows instance entries only when instances exist", () => {
    const quiet = { instanceCount: 0, hasVersionIssues: false, instanceMigrationsPending: false };
    const busy = { instanceCount: 1, hasVersionIssues: true, instanceMigrationsPending: true };

    expect(buildMenuOptions(quiet).map((o) => o.value)).toEqual(["add", "list", "doctor-check", "update", "exit"]);
    expect(buildMenuOptions(busy).map((o) => o.value)).toEqual([
      "add",
      "list",
      "info",
      "plugins",
      "autosync",
      "resync",
      "remove",
      "mcp",
      "doctor-check",
      "doctor-fix",
      "doctor-migrate",
      "update",
      "exit",
    ]);
  });

  it("counts nothing for a healthy system", () => {
    expect(summarizeIssues([])).toEqual({ issueCount: 0, errorCount: 0, warningCount: 0, hasVersionIssues: false });
  });
});

describe("instance actions", () => {
  const calls: string[] = [];
  const record = (call: string) => {
    calls.push(call);
    return Promise.resolve();
  };
  const operations = {
    syncTemplateEnv: () => record("template"),
    regenerateWrapper: () => record("wrapper"),
    toggleSyncMode: (name: string, mode: SyncMode) => record(`${name}:${mode}`),
  };

  it("offers an override only for a missing or changed wrapper", () => {
    const healthy = { providerName: null, templateStatus: "unknown", wrapperStatus: "match" } as const;
    const broken = { providerName: "glm", templateStatus: "mismatch", wrapperStatus: "missing" } as const;

    expect(buildActionOptions(instance, healthy).map((o) => o.value)).not.toContain("override-wrapper");
    const offered = buildActionOptions(instance, broken).map((o) => o.value);
    for (const value of ["sync-template", "update-wrapper", "override-wrapper", "back"]) {
      expect(offered).toContain(value);
    }
  });

  it("runs the chosen operation and rejects an unknown sync mode", async () => {
    await runInstanceAction("sync-template", instance, operations);
    await runInstanceAction("override-wrapper", instance, operations);
    await runInstanceAction("convert:full-manual", instance, operations);

    expect(calls).toEqual(["template", "wrapper", "work:full-manual"]);
    await expect(runInstanceAction("convert:bogus", instance, operations)).rejects.toThrow("Invalid sync mode: bogus");
  });
});

describe("sync mode options", () => {
  it("offers only cancel entries for the most isolated mode", () => {
    expect(buildSyncOptions(SyncMode.FullManual).map((o) => o.label)).toEqual([
      "(already at most isolated mode)",
      "Cancel",
    ]);
  });

  it("switches to a valid mode and rejects anything else", async () => {
    const toggled: string[] = [];
    const toggle = (_name: string, mode: SyncMode) => {
      toggled.push(mode);
      return Promise.resolve();
    };

    expect(await applySyncChoice("half-manual", instance, toggle)).toBe(SyncMode.HalfManual);
    expect(toggled).toEqual(["half-manual"]);
    await expect(applySyncChoice("bogus", instance, toggle)).rejects.toThrow("Invalid sync mode: bogus");
  });
});

describe("plugin picker", () => {
  it("lists only plugins the action can change", () => {
    const plugins = [plugin("on", true), plugin("off", false)];

    expect(pickablePlugins("enable", plugins).map((p) => p.id)).toEqual(["off"]);
    expect(pickablePlugins("disable", plugins).map((p) => p.id)).toEqual(["on"]);
    expect(pickablePlugins("remove", plugins)).toEqual(plugins);
  });
});

describe("mcp sources", () => {
  const stdio = { type: McpServerType.Stdio, command: "run" };
  const http = { type: McpServerType.Http };

  it("prefers the plugin copy of a server and sorts by name", () => {
    const merged = mergeMcpSources({ zeta: stdio }, { zeta: http, alpha: http }, {});

    expect(merged.map((s) => [s.name, s.source, s.pluginName])).toEqual([
      ["alpha", "custom", undefined],
      ["zeta", "plugin", "unknown"],
    ]);
  });

  it("flags a server that is missing its command or url", () => {
    expect(findMcpProblem(stdio)).toBeNull();
    expect(findMcpProblem({ type: McpServerType.Stdio })).toContain("Missing command");
    expect(findMcpProblem(http)).toContain("Missing URL");
    expect(findMcpProblem({ command: "npx" })).toBeNull();
    expect(findMcpProblem({})).toContain("Missing command");
    expect(findMcpProblem({ url: "https://example.com/mcp" })).toContain("Missing type");
    expect(findMcpProblem({ ...stdio, type: "stdo" as McpServerType })).toContain("Unknown server type");
  });

  it("requires a type field in a typed-in config", () => {
    expect(parseServerConfig('{"type":"stdio"}')).toEqual({ type: McpServerType.Stdio });
    expect(() => parseServerConfig("[]")).toThrow("Config must be a JSON object with a 'type' field");
  });
});
