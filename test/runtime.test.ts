import { describe, expect, test } from "bun:test";
import { packageManagerFor } from "@/util/runtime";

describe("packageManagerFor", () => {
  test.each([
    ["/Users/you/.bun/install/global/node_modules/claude-multi/build/cli.js", "bun"],
    ["C:\\Users\\you\\.bun\\install\\global\\node_modules\\claude-multi\\build\\cli.js", "bun"],
    ["/Users/you/Library/pnpm/global/5/.pnpm/claude-multi@0.16.0/node_modules/claude-multi/build/cli.js", "pnpm"],
    ["C:\\Users\\you\\AppData\\Local\\pnpm\\global\\5\\node_modules\\claude-multi\\build\\cli.js", "pnpm"],
    ["/usr/local/lib/node_modules/claude-multi/build/cli.js", "npm"],
    ["C:\\Users\\you\\AppData\\Roaming\\npm\\node_modules\\claude-multi\\build\\cli.js", "npm"],
  ] as const)("reads the installer from %s on either runtime", (path, manager) => {
    expect(packageManagerFor(path, true)).toBe(manager);
    expect(packageManagerFor(path, false)).toBe(manager);
  });

  test("falls back to the runtime outside node_modules", () => {
    expect(packageManagerFor("/work/claude-multi/src/util/runtime.ts", true)).toBe("bun");
    expect(packageManagerFor("/work/claude-multi/src/util/runtime.ts", false)).toBe("npm");
  });
});
