import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { symlink, readFile, mkdir, unlink, writeFile } from "node:fs/promises";
import { lstatSync, mkdtempSync, readlinkSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

describe("Directory Symlinks", () => {
  let testDir: string;
  let originDir: string;
  let linkedDir: string;

  beforeEach(async () => {
    testDir = mkdtempSync(join(tmpdir(), "claude-multi-symlink-test-"));
    originDir = join(testDir, "origin");
    linkedDir = join(testDir, "linked-dir");
    await mkdir(originDir, { recursive: true });
    await writeFile(join(originDir, "file.txt"), "Hello from origin!", "utf-8");
  });

  afterEach(() => {
    rmSync(testDir, { force: true, recursive: true });
  });

  it("reads files through a relative directory symlink", async () => {
    await symlink("origin", linkedDir, "dir");

    expect(lstatSync(linkedDir).isSymbolicLink()).toBe(true);
    expect(readlinkSync(linkedDir)).toBe("origin");
    const content = await readFile(join(linkedDir, "file.txt"), "utf-8");
    expect(content).toBe("Hello from origin!");

    await unlink(linkedDir);
  });

  it("reads files through an absolute directory symlink", async () => {
    await symlink(originDir, linkedDir, "dir");

    expect(lstatSync(linkedDir).isSymbolicLink()).toBe(true);
    expect(readlinkSync(linkedDir)).toBe(originDir);
    const content = await readFile(join(linkedDir, "file.txt"), "utf-8");
    expect(content).toBe("Hello from origin!");
  });

  it("resolves symlinks from a nested instance directory", async () => {
    const nestedInstanceDir = join(testDir, ".claude-test-instance");
    const nestedSkillsLink = join(nestedInstanceDir, "skills");
    await mkdir(nestedInstanceDir, { recursive: true });

    await symlink(originDir, nestedSkillsLink, "dir");

    expect(lstatSync(nestedSkillsLink).isSymbolicLink()).toBe(true);
    expect(readlinkSync(nestedSkillsLink)).toBe(originDir);
    const content = await readFile(join(nestedSkillsLink, "file.txt"), "utf-8");
    expect(content).toBe("Hello from origin!");
  });
});
