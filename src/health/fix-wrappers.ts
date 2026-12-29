import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { Instance } from "@/config";
import { buildWrapperScript, extractClaudePathFromWrapper, tryGetClaudePath } from "@/wrapper";

function repointWrapper(inst: Instance, claudePath: string): boolean {
  if (!existsSync(inst.binaryPath)) return false;

  try {
    const content = readFileSync(inst.binaryPath, "utf-8");
    const currentBin = extractClaudePathFromWrapper(content);
    if (!currentBin || currentBin === claudePath) return false;

    const newContent = buildWrapperScript(inst, claudePath);
    if (content !== newContent) {
      if (process.platform === "win32" || inst.binaryPath.endsWith(".cmd")) {
        writeFileSync(inst.binaryPath, newContent);
      } else {
        writeFileSync(inst.binaryPath, newContent, { mode: 0o755 });
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function fixWrapperVersions(instances: Instance[]): string[] {
  const expectedClaudePath = tryGetClaudePath();
  if (!expectedClaudePath) return [];

  const fixed: string[] = [];
  for (const inst of instances) {
    if (repointWrapper(inst, expectedClaudePath)) fixed.push(inst.name);
  }
  return fixed;
}
