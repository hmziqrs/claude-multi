import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  clearTestDefaultClaudeDir,
  copyMcpServersFromDefault,
  getInstanceMcpServers,
  hasDefaultMcpConfig,
  removeCustomMcpServer,
  setCustomMcpServer,
  setTestDefaultClaudeDir,
} from "@/config";
import { ErrorCode } from "@/errors";

const SERVER = { type: "stdio", command: "example" } as const;

describe("MCP servers in .claude.json", () => {
  let root = "";
  let configDir = "";

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "claude-multi-mcp-"));
    configDir = join(root, "instance");
    setTestDefaultClaudeDir(join(root, ".claude"));
  });

  afterEach(() => {
    clearTestDefaultClaudeDir();
    rmSync(root, { force: true, recursive: true });
  });

  const writeJson = (path: string, value: unknown): void => writeFileSync(join(root, path), JSON.stringify(value));
  const readState = (): Record<string, unknown> =>
    JSON.parse(readFileSync(join(configDir, ".claude.json"), "utf-8")) as Record<string, unknown>;

  test("adding and removing a server keeps the rest of the state file", async () => {
    await setCustomMcpServer(configDir, "one", SERVER);
    await setCustomMcpServer(configDir, "two", SERVER);
    expect(readState()).toMatchObject({ hasCompletedOnboarding: true, mcpServers: { one: SERVER, two: SERVER } });

    await removeCustomMcpServer(configDir, "one");
    await removeCustomMcpServer(configDir, "two");
    expect(readState()).toMatchObject({ hasCompletedOnboarding: true, mcpServers: {} });
  });

  test("the default config is read from .claude.json next to the .claude directory", async () => {
    expect(await hasDefaultMcpConfig()).toBe(false);
    writeJson(".claude.json", { mcpServers: { shared: SERVER }, userID: "default-user" });

    expect(await hasDefaultMcpConfig()).toBe(true);
    expect(await copyMcpServersFromDefault(configDir)).toBe(true);
    expect(readState().mcpServers).toEqual({ shared: SERVER });
    expect(readState().userID).not.toBe("default-user");
  });

  test("changing servers moves the ones an older version put in settings.json", async () => {
    await setCustomMcpServer(configDir, "seed", SERVER);
    writeJson("instance/.claude.json", { userID: "kept" });
    writeJson("instance/settings.json", { mcpServers: { old: SERVER } });
    expect((await getInstanceMcpServers(configDir)).fromUser).toEqual({ old: SERVER });

    await setCustomMcpServer(configDir, "new", SERVER);
    expect(readState()).toEqual({ userID: "kept", mcpServers: { old: SERVER, new: SERVER } });
  });

  test("a corrupt .claude.json is left alone", async () => {
    await setCustomMcpServer(configDir, "seed", SERVER);
    writeFileSync(join(configDir, ".claude.json"), "{ broken");
    await expect(setCustomMcpServer(configDir, "new", SERVER)).rejects.toMatchObject({
      code: ErrorCode.CONFIG_CORRUPTED,
    });
    expect(readFileSync(join(configDir, ".claude.json"), "utf-8")).toBe("{ broken");
  });
});
