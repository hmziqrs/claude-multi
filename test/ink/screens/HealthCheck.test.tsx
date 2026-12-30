import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render } from "ink-testing-library";
import { createWorkspace, type, waitForFrame, type Key } from "@test/ink/support";
import * as health from "@/health";
import { App } from "@/ink/App";

const TO_DOCTOR_CHECK: Key[] = [...Array<Key>(8).fill("down"), "enter"];

let workspace: Awaited<ReturnType<typeof createWorkspace>>;

beforeEach(async () => {
  workspace = await createWorkspace(["glm"]);
});

afterEach(() => {
  cleanup();
  workspace.restore();
});

async function openHealthScreen() {
  const app = render(<App />);
  await waitForFrame(app.lastFrame, "Doctor check");
  await type(app.stdin, ...TO_DOCTOR_CHECK);
  await waitForFrame(app.lastFrame, "System Health");
  return app;
}

test("a crashed check is reported instead of a healthy system", async () => {
  const spy = spyOn(health, "runHealthChecks").mockImplementation(() => {
    throw new Error("check exploded");
  });

  try {
    const app = await openHealthScreen();
    await waitForFrame(app.lastFrame, "Health check failed");
    expect(app.lastFrame()).not.toContain("All systems healthy");
  } finally {
    spy.mockRestore();
  }
});

test("an unreadable status file does not hide the issues found", async () => {
  writeFileSync(join(workspace.root, ".claude-multi", "health-status.json"), "{}");

  const app = await openHealthScreen();

  await waitForFrame(app.lastFrame, "Config directory missing");
  expect(app.lastFrame()).not.toContain("All systems healthy");
});
