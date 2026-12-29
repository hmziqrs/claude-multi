import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PROVIDER_TEMPLATES } from "./providers";
import { detectRegionFromBaseUrl, providerHasRegions } from "./regions";

const VARIANTS_BY_PROVIDER: Record<string, { modelPrefix: string; variant: string }> = {
  minimax: { modelPrefix: "MiniMax-M4-Highspeed", variant: "minimax-highspeed" },
  kimi: { modelPrefix: "kimi-k3.1-pro-highspeed", variant: "kimi-highspeed" },
  mimo: { modelPrefix: "mimo-v2.6-pro-ultraspeed", variant: "mimo-ultraspeed" },
  "mimo-token": { modelPrefix: "mimo-v2.6-pro-ultraspeed", variant: "mimo-token-ultraspeed" },
};

function withoutTrailingSlash(url: string): string {
  return url.endsWith("/") ? url.slice(0, -1) : url;
}

export function getProviderByBaseUrl(baseUrl: string): string | null {
  const normalizedBaseUrl = withoutTrailingSlash(baseUrl);

  for (const [name, template] of Object.entries(PROVIDER_TEMPLATES)) {
    const templateUrl = template.settings.env.ANTHROPIC_BASE_URL;
    if (!templateUrl || providerHasRegions(name)) continue;
    if (normalizedBaseUrl === withoutTrailingSlash(templateUrl)) return name;
  }

  return detectRegionFromBaseUrl(normalizedBaseUrl) ? "mimo-token" : null;
}

function refineByModel(provider: string, model: string): string {
  const candidate = VARIANTS_BY_PROVIDER[provider];
  return candidate && model.startsWith(candidate.modelPrefix) ? candidate.variant : provider;
}

export function detectProvider(configDir: string): string | null {
  try {
    const settingsFile = join(configDir, "settings.json");
    if (!existsSync(settingsFile)) return null;
    const raw = JSON.parse(readFileSync(settingsFile, "utf-8")) as Record<string, unknown>;
    const env = raw.env as Record<string, string> | undefined;
    if (!env?.ANTHROPIC_BASE_URL) return null;
    const provider = getProviderByBaseUrl(env.ANTHROPIC_BASE_URL);
    if (!provider) return null;

    const model = typeof env.ANTHROPIC_MODEL === "string" ? env.ANTHROPIC_MODEL : "";
    return refineByModel(provider, model);
  } catch {
    return null;
  }
}
