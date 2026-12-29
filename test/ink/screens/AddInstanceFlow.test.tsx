import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { cleanup, render } from "ink-testing-library";
import { createWorkspace, fixtureInstance, type, waitForFrame } from "@test/ink/support";
import { addInstance, listInstances } from "@/config";
import { AddInstance } from "@/ink/screens/AddInstance";
import { createFromWizard } from "@/ink/screens/add-instance/create";
import { initialState } from "@/ink/screens/add-instance/state";
import { getAvailableProviders } from "@/templates";
import { CopyOption, SyncMode } from "@/constants";

describe("AddInstance flow", () => {
  let workspace: Awaited<ReturnType<typeof createWorkspace>>;

  beforeEach(async () => {
    workspace = await createWorkspace();
  });

  afterEach(() => {
    cleanup();
    workspace.restore();
  });

  it("keeps q as text while naming the instance", async () => {
    const { lastFrame, stdin } = render(<AddInstance onBack={() => {}} />);
    await waitForFrame(lastFrame, "Instance name:");

    await type(stdin, { text: "q" }, { text: "a" });

    await waitForFrame(lastFrame, "qa");
  });

  it("shows why creation failed and leaves the existing instance alone", async () => {
    const { lastFrame, stdin } = render(<AddInstance onBack={() => {}} />);
    await waitForFrame(lastFrame, "Instance name:");
    await type(stdin, { text: "taken" }, "enter");
    await waitForFrame(lastFrame, "Select a provider:");

    await addInstance(fixtureInstance("taken", workspace.root));

    for (let row = 0; row < getAvailableProviders().length; row++) await type(stdin, "down");
    await type(stdin, "enter");
    await waitForFrame(lastFrame, "Use default paths?");
    await type(stdin, { text: "y" });
    await waitForFrame(lastFrame, "Starting fresh.");
    await type(stdin, { text: "y" });

    await waitForFrame(lastFrame, "Instance 'taken' already exists");
    expect(lastFrame()).toContain("Instance name:");
    expect((await listInstances()).map((i) => i.name)).toEqual(["taken"]);
  });
});

describe("createFromWizard", () => {
  let workspace: Awaited<ReturnType<typeof createWorkspace>>;

  beforeEach(async () => {
    workspace = await createWorkspace(["taken"]);
  });

  afterEach(() => {
    workspace.restore();
  });

  it("never removes an instance or wrapper that already existed", async () => {
    const existing = fixtureInstance("taken", workspace.root);
    mkdirSync(dirname(existing.binaryPath), { recursive: true });
    writeFileSync(existing.binaryPath, "original wrapper");

    const attempt = createFromWizard(
      initialState("taken"),
      { copyOption: CopyOption.None, syncMode: SyncMode.FullManual },
      addInstance,
    );

    await expect(attempt).rejects.toThrow("Instance 'taken' already exists");
    expect((await listInstances()).map((i) => i.name)).toEqual(["taken"]);
    expect(existsSync(existing.binaryPath)).toBe(true);
  });
});
