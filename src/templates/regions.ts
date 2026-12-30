import { ClaudeMultiError, ErrorCode } from "@/errors";
import { MIMO_TOKEN_REGIONS } from "./mimo";
import type { ProviderRegion, ProviderTemplate } from "./types";

const PROVIDER_REGION_MAPS: Record<string, Record<string, ProviderRegion>> = {
  "mimo-token": MIMO_TOKEN_REGIONS,
  "mimo-token-ultraspeed": MIMO_TOKEN_REGIONS,
};

export function providerHasRegions(providerName: string): boolean {
  return providerName in PROVIDER_REGION_MAPS;
}

export function getProviderRegions(providerName: string): Record<string, ProviderRegion> | undefined {
  return PROVIDER_REGION_MAPS[providerName];
}

function matchesBaseUrl(regionUrl: string, baseUrl: string): boolean {
  const escaped = regionUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${escaped}/?$`).test(baseUrl);
}

export function detectRegionFromBaseUrl(baseUrl: string): string | null {
  for (const regionMap of Object.values(PROVIDER_REGION_MAPS)) {
    for (const [regionCode, region] of Object.entries(regionMap)) {
      if (matchesBaseUrl(region.baseUrl, baseUrl)) return regionCode;
    }
  }
  return null;
}

export function resolveRegionTemplate(template: ProviderTemplate, region: string): ProviderTemplate {
  if (!providerHasRegions(template.name)) return template;

  const regionMap = PROVIDER_REGION_MAPS[template.name];
  const regionConfig = regionMap?.[region];
  if (!regionConfig) {
    throw new ClaudeMultiError(
      ErrorCode.INVALID_INPUT,
      `Unknown region '${region}' for ${template.name}. Available: ${regionMap ? Object.keys(regionMap).join(", ") : "none"}`,
    );
  }

  const resolved = structuredClone(template);
  resolved.settings.env.ANTHROPIC_BASE_URL = regionConfig.baseUrl;
  return resolved;
}
