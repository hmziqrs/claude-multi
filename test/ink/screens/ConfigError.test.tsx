import { afterEach, beforeEach, expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render } from "ink-testing-library";
import { createWorkspace, waitForFrame } from "@test/ink/support";
import { App } from "@/ink/App";

let workspace: Awaited<ReturnType<typeof createWorkspace>>;

beforeEach(async () => {
  workspace = await createWorkspace(["glm"]);
});

afterEach(() => {
  cleanup();
  workspace.restore();
});

test("a corrupt registry shows its error, not an empty menu", async () => {
  writeFileSync(join(workspace.root, ".claude-multi", "config.json"), "{ broken");
  const { lastFrame } = render(<App />);

  await waitForFrame(lastFrame, "Config file is corrupted");
  expect(lastFrame()).not.toContain("Add new instance");
});
