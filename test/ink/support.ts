import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { restoreEnv } from "@test/test-utils";
import {
  clearTestConfigDir,
  clearTestDefaultClaudeDir,
  saveConfigAtomic,
  setTestConfigDir,
  setTestDefaultClaudeDir,
  type Instance,
} from "@/config";
import { getClaudeMultiVersion } from "@/version";

const KEYS = { enter: "\r", down: "\u001B[B", escape: "\u001B" } as const;

export type Key = keyof typeof KEYS;

export function fixtureInstance(name: string, root: string): Instance {
  return {
    name,
    configDir: join(root, `.claude-${name}`),
    binaryPath: join(root, ".local", "bin", `claude-${name}`),
    createdAt: "2025-01-01T00:00:00.000Z",
    createdWithVersion: getClaudeMultiVersion(),
  };
}

export async function createWorkspace(instanceNames: string[] = []) {
  const root = mkdtempSync(join(tmpdir(), "claude-multi-ink-"));
  const originalHome = process.env.HOME;
  const originalMultiHome = process.env.CLAUDE_MULTI_HOME;
  process.env.HOME = root;
  process.env.CLAUDE_MULTI_HOME = root;
  setTestConfigDir(join(root, ".claude-multi"));
  setTestDefaultClaudeDir(join(root, ".claude"));

  const version = getClaudeMultiVersion();
  const instances = instanceNames.map((name) => fixtureInstance(name, root));
  await saveConfigAtomic({ instances, version: "2.0.0", instanceMigrationVersion: version });

  const restore = () => {
    restoreEnv("HOME", originalHome);
    restoreEnv("CLAUDE_MULTI_HOME", originalMultiHome);
    clearTestConfigDir();
    clearTestDefaultClaudeDir();
    rmSync(root, { recursive: true, force: true });
  };

  return { root, restore };
}

export async function waitForFrame(lastFrame: () => string | undefined, text: string): Promise<void> {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (lastFrame()?.includes(text)) return;
    await Bun.sleep(10);
  }
  throw new Error(`Frame never showed "${text}". Last frame:\n${lastFrame()}`);
}

export async function type(stdin: { write: (data: string) => void }, ...inputs: (Key | { text: string })[]) {
  for (const input of inputs) {
    await Bun.sleep(30);
    stdin.write(typeof input === "string" ? KEYS[input] : input.text);
  }
  await Bun.sleep(30);
}
