import { afterEach, beforeEach, describe, expect, it } from "bun:test";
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
