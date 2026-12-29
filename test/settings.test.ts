import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { enablePlugin, setCustomMcpServer, setEnabledPlugins } from "@/config";
import { ErrorCode } from "@/errors";

const BROKEN_SETTINGS = '{ "env": { "ANTHROPIC_AUTH_TOKEN": "keep-me" ';

describe("updating a corrupted settings.json", () => {
  let configDir = "";

  beforeEach(() => {
    configDir = mkdtempSync(join(tmpdir(), "claude-multi-settings-"));
    writeFileSync(join(configDir, "settings.json"), BROKEN_SETTINGS);
  });

  afterEach(() => {
    rmSync(configDir, { force: true, recursive: true });
  });

  test.each([
    ["enablePlugin", () => enablePlugin(configDir, "example")],
    ["setEnabledPlugins", () => setEnabledPlugins(configDir, { example: true })],
    ["setCustomMcpServer", () => setCustomMcpServer(configDir, "example", { type: "stdio", command: "example" })],
  ])("%s fails and leaves the file alone", async (_name, update) => {
    await expect(update()).rejects.toMatchObject({ code: ErrorCode.CONFIG_CORRUPTED });
    expect(readFileSync(join(configDir, "settings.json"), "utf-8")).toBe(BROKEN_SETTINGS);
  });
});
