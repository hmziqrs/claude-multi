import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render } from "ink-testing-library";
import { createWorkspace, type, waitForFrame } from "@test/ink/support";
import * as config from "@/config";
import { ManageMcp } from "@/ink/screens/ManageMcp";
import { ManagePlugins } from "@/ink/screens/ManagePlugins";
import { RemoveInstance } from "@/ink/screens/RemoveInstance";

let workspace: Awaited<ReturnType<typeof createWorkspace>>;

beforeEach(async () => {
  workspace = await createWorkspace(["solo"]);
});

afterEach(() => {
  cleanup();
  workspace.restore();
});

const configDir = () => join(workspace.root, ".claude-solo");

function held<T>() {
  let release: (value: T) => void = () => {};
  const promise = new Promise<T>((resolve) => {
    release = resolve;
  });
  return { promise, release: (value: T) => release(value) };
}

test("Esc and q do nothing while an instance is being removed", async () => {
  const removal = held<null>();
  const spy = spyOn(config, "removeInstance").mockImplementation(() => removal.promise);
  let backs = 0;

  try {
    const app = render(<RemoveInstance onBack={() => backs++} />);
    await waitForFrame(app.lastFrame, "Select an instance to remove");
    await type(app.stdin, "enter");
    await waitForFrame(app.lastFrame, "Confirm removal?");
    await type(app.stdin, { text: "y" });
    await waitForFrame(app.lastFrame, "Removing");
    await type(app.stdin, "escape", { text: "q" });

    expect(backs).toBe(0);
    removal.release(null);
    await waitForFrame(app.lastFrame, "removed successfully");
  } finally {
    spy.mockRestore();
  }
});

describe("removing a plugin", () => {
  const pluginDir = () => join(configDir(), "plugins/marketplaces/claude-plugins-official/plugins/known");

  async function pickPlugin(onBack: () => void = () => {}) {
    mkdirSync(pluginDir(), { recursive: true });
    const app = render(<ManagePlugins onBack={onBack} />);
    await waitForFrame(app.lastFrame, "What would you like to do?");
    await type(app.stdin, "down", "enter");
    await waitForFrame(app.lastFrame, "Select an instance");
    await type(app.stdin, "enter");
    await waitForFrame(app.lastFrame, "Select plugins to remove");
    await type(app.stdin, { text: " " }, "enter");
    await waitForFrame(app.lastFrame, "Remove 1 plugin(s) from 'solo'?");
    return app;
  }

  test("asks first and keeps the plugin when declined", async () => {
    const app = await pickPlugin();
    expect(app.lastFrame()).toContain("known");
    await type(app.stdin, "enter");

    await waitForFrame(app.lastFrame, "Select plugins to remove");
    expect(existsSync(pluginDir())).toBe(true);
  });

  test("removes the plugin once confirmed", async () => {
    const app = await pickPlugin();
    await type(app.stdin, { text: "y" });

    await waitForFrame(app.lastFrame, "Removed 1 plugin(s) from 'solo'");
    expect(existsSync(pluginDir())).toBe(false);
  });

  test("ignores Esc and q while the plugin is being removed", async () => {
    const removal = held<void>();
    const spy = spyOn(config, "removeSinglePlugin").mockImplementation(() => removal.promise);
    let backs = 0;

    try {
      const app = await pickPlugin(() => backs++);
      await type(app.stdin, { text: "y" });
      await waitForFrame(app.lastFrame, "Removing");
      await type(app.stdin, "escape", "escape", { text: "q" });

      expect(backs).toBe(0);
      expect(app.lastFrame()).toContain("Removing");
      removal.release();
      await waitForFrame(app.lastFrame, "Removed 1 plugin(s)");
    } finally {
      spy.mockRestore();
    }
  });
});

describe("removing an MCP server", () => {
  const stateFile = () => join(configDir(), ".claude.json");
  const servers = () => (JSON.parse(readFileSync(stateFile(), "utf-8")) as { mcpServers: object }).mcpServers;

  async function pickServer() {
    mkdirSync(configDir(), { recursive: true });
    writeFileSync(stateFile(), JSON.stringify({ mcpServers: { alpha: { type: "stdio", command: "a" } } }));
    const app = render(<ManageMcp onBack={() => {}} />);
    await waitForFrame(app.lastFrame, "What would you like to do?");
    await type(app.stdin, "down", "down", "down", "down", "enter");
    await waitForFrame(app.lastFrame, "Select an instance");
    await type(app.stdin, "enter");
    await waitForFrame(app.lastFrame, "Select a custom MCP server to remove");
    await type(app.stdin, "enter");
    await waitForFrame(app.lastFrame, "Remove MCP server 'alpha' from 'solo'?");
    return app;
  }

  test("asks first and keeps the server when declined", async () => {
    const app = await pickServer();
    await type(app.stdin, { text: "n" });

    await waitForFrame(app.lastFrame, "Select a custom MCP server to remove");
    expect(servers()).toHaveProperty("alpha");
  });

  test("removes the server once confirmed", async () => {
    const app = await pickServer();
    await type(app.stdin, { text: "y" });

    await waitForFrame(app.lastFrame, "Removed custom MCP server 'alpha'");
    expect(servers()).not.toHaveProperty("alpha");
  });
});
