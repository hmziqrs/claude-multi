import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render } from "ink-testing-library";
import { createWorkspace, type, waitForFrame } from "@test/ink/support";
import { ManageMcp } from "@/ink/screens/ManageMcp";

async function stopsRendering(frameCount: () => number): Promise<boolean> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const before = frameCount();
    await Bun.sleep(100);
    if (frameCount() === before) return true;
  }
  return false;
}

describe("ManageMcp with one instance", () => {
  let workspace: Awaited<ReturnType<typeof createWorkspace>>;

  beforeEach(async () => {
    workspace = await createWorkspace(["solo"]);
  });

  afterEach(() => {
    cleanup();
    workspace.restore();
  });

  it("settles after refusing to copy", async () => {
    const app = render(<ManageMcp onBack={() => {}} />);
    await waitForFrame(app.lastFrame, "What would you like to do?");
    await type(app.stdin, "down", "down", "enter");
    await waitForFrame(app.lastFrame, "Need at least 2 instances to copy");

    expect(await stopsRendering(() => app.stdout.frames.length)).toBe(true);
  });
});

describe("ManageMcp with two instances", () => {
  let workspace: Awaited<ReturnType<typeof createWorkspace>>;

  beforeEach(async () => {
    workspace = await createWorkspace(["source", "target"]);
  });

  afterEach(() => {
    cleanup();
    workspace.restore();
  });

  it("merges a copy and names the server the target kept", async () => {
    const stateFile = (name: string) => join(workspace.root, `.claude-${name}`, ".claude.json");
    for (const name of ["source", "target"]) {
      mkdirSync(join(workspace.root, `.claude-${name}`), { recursive: true });
      const servers = { [`only-${name}`]: { command: name }, clash: { command: name } };
      writeFileSync(stateFile(name), JSON.stringify({ mcpServers: servers }));
    }

    const app = render(<ManageMcp onBack={() => {}} />);
    await waitForFrame(app.lastFrame, "What would you like to do?");
    await type(app.stdin, "down", "down", "enter");
    await waitForFrame(app.lastFrame, "Source instance:");
    await type(app.stdin, "enter");
    await waitForFrame(app.lastFrame, "Target instance:");
    await type(app.stdin, "enter");
    await waitForFrame(app.lastFrame, "keeps its own version of: clash");

    expect(JSON.parse(readFileSync(stateFile("target"), "utf-8"))).toEqual({
      mcpServers: {
        "only-source": { command: "source" },
        "only-target": { command: "target" },
        clash: { command: "target" },
      },
    });
  });
});
