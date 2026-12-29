import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { Instance } from "@/config";
import { buildWrapperScript, extractClaudePathFromWrapper, tryGetClaudePath } from "@/wrapper";

export interface WrapperRepairs {
  fixed: string[];
  failed: string[];
}

function repointWrapper(inst: Instance, claudePath: string): "fixed" | "failed" | "unchanged" {
  if (!existsSync(inst.binaryPath)) return "unchanged";

  try {
    const content = readFileSync(inst.binaryPath, "utf-8");
    const currentBin = extractClaudePathFromWrapper(content);
    if (!currentBin || currentBin === claudePath) return "unchanged";

    const newContent = buildWrapperScript(inst, claudePath);
    if (content !== newContent) {
      if (process.platform === "win32" || inst.binaryPath.endsWith(".cmd")) {
        writeFileSync(inst.binaryPath, newContent);
      } else {
        writeFileSync(inst.binaryPath, newContent, { mode: 0o755 });
      }
    }
    return "fixed";
  } catch {
    return "failed";
  }
}

export function fixWrapperVersions(instances: Instance[]): WrapperRepairs {
  const repairs: WrapperRepairs = { fixed: [], failed: [] };
  const expectedClaudePath = tryGetClaudePath();
  if (!expectedClaudePath) return repairs;

  for (const inst of instances) {
    const outcome = repointWrapper(inst, expectedClaudePath);
    if (outcome !== "unchanged") repairs[outcome].push(inst.name);
  }
  return repairs;
}
