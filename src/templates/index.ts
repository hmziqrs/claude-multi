export {
  applyProviderTemplate,
  getApiKeyPlaceholder,
  getAuthEnvVar,
  getAvailableProviders,
  getProviderTemplate,
} from "./catalog";
export { detectProvider, getProviderByBaseUrl } from "./detect";
export { LEGACY_ENV_DEFAULTS } from "./legacy-defaults";
export { detectRegionFromBaseUrl, getProviderRegions, providerHasRegions, resolveRegionTemplate } from "./regions";
export {
  needsProviderTemplateSync,
  syncProviderEnvToSettings,
  type ProviderEnvSyncResult,
  type TunableEnvPolicy,
} from "./sync";
export type { ProviderTemplate } from "./types";
