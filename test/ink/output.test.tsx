import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { cleanup, render } from "ink-testing-library";
import { createWorkspace, waitForFrame } from "./support";
import { App } from "@/ink/App";
import { print, printError } from "@/output";

describe("output while the app is mounted", () => {
  let workspace: Awaited<ReturnType<typeof createWorkspace>>;

  beforeEach(async () => {
    workspace = await createWorkspace();
  });

  afterEach(() => {
    cleanup();
    workspace.restore();
  });

  it("writes a printed line once, above an unchanged frame", async () => {
    const app = render(<App />);
    await waitForFrame(app.lastFrame, "Add new instance");
    await Bun.sleep(50);
    const frame = app.lastFrame();
    const written = app.stdout.frames.length;
    const direct = spyOn(process.stdout, "write");

    print("synced plugins");

    expect(app.stdout.frames.slice(written)).toEqual([`synced plugins\n${frame}`]);
    expect(direct).not.toHaveBeenCalled();
    direct.mockRestore();
  });

  it("sends errors to the app's stderr and hands the streams back on unmount", async () => {
    const app = render(<App />);
    await waitForFrame(app.lastFrame, "Add new instance");

    printError("sync failed");
    expect(app.stderr.frames).toContain("sync failed\n");

    app.unmount();
    const direct = spyOn(process.stdout, "write").mockImplementation(() => true);
    print("after exit");

    expect(direct).toHaveBeenCalledWith("after exit\n");
    direct.mockRestore();
  });
});
