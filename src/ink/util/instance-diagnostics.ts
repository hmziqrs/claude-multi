import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Instance } from "@/config";
import { detectProvider, getProviderTemplate, needsProviderTemplateSync } from "@/templates";
import { generateWrapperScriptSafe } from "@/wrapper";

export type TemplateMismatchStatus = "match" | "mismatch" | "unknown";
export type WrapperMismatchStatus = "match" | "mismatch" | "missing" | "unknown";

export interface TemplateDiagnostic {
  status: TemplateMismatchStatus;
  providerName: string | null;
}

export interface WrapperDiagnostic {
  status: WrapperMismatchStatus;
}

export function detectTemplateMismatch(instance: Instance): TemplateDiagnostic {
  const providerName = instance.providerTemplate ?? detectProvider(instance.configDir);
  if (!providerName) {
    return { status: "unknown", providerName: null };
  }

  if (!getProviderTemplate(providerName)) {
    return { status: "unknown", providerName };
  }

  const settingsFile = join(instance.configDir, "settings.json");
  if (!existsSync(settingsFile)) {
    return { status: "unknown", providerName };
  }

  try {
    const needsSync = needsProviderTemplateSync(instance.configDir, {
      providerTemplate: providerName,
      providerRegion: instance.providerRegion,
      tunablePolicy: "preserve-custom",
    });
    return { status: needsSync ? "mismatch" : "match", providerName };
  } catch {
    return { status: "unknown", providerName };
  }
}

export function detectWrapperMismatch(instance: Instance): WrapperDiagnostic {
  if (!existsSync(instance.binaryPath)) {
    return { status: "missing" };
  }

  const expected = generateWrapperScriptSafe({
    name: instance.name,
    configDir: instance.configDir,
    binaryPath: instance.binaryPath,
  });

  if (expected === null) {
    return { status: "unknown" };
  }

  try {
    const current = readFileSync(instance.binaryPath, "utf-8");
    return current === expected ? { status: "match" } : { status: "mismatch" };
  } catch {
    return { status: "unknown" };
  }
}
