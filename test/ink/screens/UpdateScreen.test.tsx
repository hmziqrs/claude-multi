import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render } from "ink-testing-library";
import { createWorkspace, type, waitForFrame } from "@test/ink/support";
import { restoreEnv } from "@test/test-utils";
import { UpdateScreen } from "@/ink/screens/UpdateScreen";

const originalFetch = globalThis.fetch;
const originalPath = process.env.PATH;
const originalClaudePath = process.env.CLAUDE_MULTI_CLAUDE_PATH;

let workspace: Awaited<ReturnType<typeof createWorkspace>>;

beforeEach(async () => {
  workspace = await createWorkspace();
});

afterEach(() => {
  cleanup();
  workspace.restore();
  globalThis.fetch = originalFetch;
  restoreEnv("PATH", originalPath);
  restoreEnv("CLAUDE_MULTI_CLAUDE_PATH", originalClaudePath);
  process.exitCode = 0;
});

function fakePackageManagers(exitCode: number): void {
  const bin = join(workspace.root, "package-managers");
  mkdirSync(bin, { recursive: true });
  for (const name of ["bun", "npm", "pnpm"]) {
    writeFileSync(join(bin, name), `#!/bin/sh\nexit ${exitCode}\n`, { mode: 0o755 });
  }
  process.env.PATH = `${bin}:/usr/bin:/bin`;
}

test.skipIf(process.platform === "win32")(
  "a failed self-update sets exit code 1, a later success clears it",
  async () => {
    globalThis.fetch = (() => Promise.resolve(Response.json({ version: "999.0.0" }))) as unknown as typeof fetch;
    process.env.CLAUDE_MULTI_CLAUDE_PATH = join(workspace.root, "no-claude");
    fakePackageManagers(1);

    const app = render(<UpdateScreen onBack={() => {}} />);
    await waitForFrame(app.lastFrame, "Update claude-multi");
    await type(app.stdin, "enter");
    await waitForFrame(app.lastFrame, "Failed to update claude-multi");
    expect(process.exitCode).toBe(1);

    fakePackageManagers(0);
    await type(app.stdin, "enter");
    await waitForFrame(app.lastFrame, "updated to v999.0.0");
    expect(process.exitCode).toBe(0);
  },
);
