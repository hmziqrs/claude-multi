import chalk from "chalk";
import { failWith } from "@/commands/shared";
import { toMessage } from "@/errors";
import { print } from "@/output";
import {
  getAvailableProviders,
  getProviderRegions,
  getProviderTemplate,
  providerHasRegions,
  resolveRegionTemplate,
  type ProviderTemplate,
} from "@/templates";

const DEFAULT_REGION = "cn";

export interface ProviderSelection {
  template: ProviderTemplate;
  apiKey: string;
  region?: string;
}

export interface ProviderOptions {
  provider?: string;
  apiKey?: string;
  region?: string;
}

export function availableProviderNames(): string {
  return getAvailableProviders()
    .map((provider) => provider.name)
    .join(", ");
}

function regionOrDefault(providerName: string, requested: string | undefined): string {
  if (requested) return requested;
  const regions = getProviderRegions(providerName);
  const available = regions ? Object.keys(regions).join(", ") : DEFAULT_REGION;
  print(chalk.yellow(`⚠ No --region specified, defaulting to ${DEFAULT_REGION}. Available: ${available}`));
  return DEFAULT_REGION;
}

function applyRegion(template: ProviderTemplate, apiKey: string, requested: string | undefined): ProviderSelection {
  if (!providerHasRegions(template.name)) {
    if (requested) print(chalk.yellow(`⚠ --region is ignored for non-regional provider '${template.name}'`));
    return { template, apiKey };
  }
  const region = regionOrDefault(template.name, requested);
  try {
    return { template: resolveRegionTemplate(template, region), apiKey, region };
  } catch (err: unknown) {
    return failWith(`✗ ${toMessage(err)}`);
  }
}

export function resolveProvider(options: ProviderOptions): ProviderSelection | undefined {
  if (!options.provider) return undefined;
  const template =
    getProviderTemplate(options.provider) ??
    failWith(`✗ Unknown provider '${options.provider}'. Available: ${availableProviderNames()}`);
  if (!options.apiKey) failWith("✗ --api-key is required when using --provider");
  return applyRegion(template, options.apiKey, options.region);
}
