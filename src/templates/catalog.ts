import { PROVIDER_TEMPLATES } from "./providers";
import type { AuthEnvVar, ProviderTemplate } from "./types";

const API_KEY_PREFIXES: Record<string, string> = {
  "mimo-token": "tp-",
  "mimo-token-ultraspeed": "tp-",
  "qwen-coding": "sk-sp-",
  "qwen-token": "sk-sp-",
  "opencode-go": "oc_sk_",
  openrouter: "sk-or-v1-",
};

export function getApiKeyPlaceholder(providerName: string): string {
  const prefix = API_KEY_PREFIXES[providerName];
  return prefix ? `${prefix}...` : "sk-...";
}

export function getAvailableProviders(): ProviderTemplate[] {
  return Object.values(PROVIDER_TEMPLATES);
}

export function getProviderTemplate(name: string): ProviderTemplate | undefined {
  const key = name.toLowerCase();
  return Object.hasOwn(PROVIDER_TEMPLATES, key) ? PROVIDER_TEMPLATES[key] : undefined;
}

export function getAuthEnvVar(template: ProviderTemplate): AuthEnvVar {
  return template.authEnvVar ?? "ANTHROPIC_AUTH_TOKEN";
}

export function applyProviderTemplate(template: ProviderTemplate, apiKey: string): Record<string, unknown> {
  const settings = structuredClone(template.settings);
  settings.env[getAuthEnvVar(template)] = apiKey;
  return settings;
}
