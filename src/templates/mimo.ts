import type { ProviderRegion, ProviderTemplate } from "./types";

export const MIMO: ProviderTemplate = {
  name: "mimo",
  displayName: "Xiaomi MiMo",
  description: "MiMo-V2.6-Pro and MiMo-V2.6-Flash via platform.xiaomimimo.com, pay-per-token API",
  settings: {
    env: {
      ANTHROPIC_AUTH_TOKEN: "",
      ANTHROPIC_BASE_URL: "https://api.xiaomimimo.com/anthropic",
      API_TIMEOUT_MS: "3000000",
      ANTHROPIC_MODEL: "mimo-v2.6-pro[1m]",
      ANTHROPIC_DEFAULT_OPUS_MODEL: "mimo-v2.6-pro[1m]",
      ANTHROPIC_DEFAULT_SONNET_MODEL: "mimo-v2.6-pro[1m]",
      ANTHROPIC_DEFAULT_FABLE_MODEL: "mimo-v2.6-pro[1m]",
      ANTHROPIC_DEFAULT_HAIKU_MODEL: "mimo-v2.6-flash[1m]",
      CLAUDE_CODE_SUBAGENT_MODEL: "mimo-v2.6-flash[1m]",
      CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
    },
    includeCoAuthoredBy: false,
    alwaysThinkingEnabled: false,
  },
};

export const MIMO_ULTRASPEED: ProviderTemplate = {
  name: "mimo-ultraspeed",
  displayName: "Xiaomi MiMo (Ultraspeed)",
  description:
    "MiMo-V2.6-Pro-Ultraspeed (up to 20x faster) and MiMo-V2.6-Flash via platform.xiaomimimo.com — 10x per-token cost",
  warning:
    "High cost: mimo-v2.6-pro-ultraspeed costs 10x standard V2.6-Pro ($4.35/1M input, $8.70/1M output vs $0.435/$0.87). Real-time API only (no Batch API).",
  settings: {
    env: {
      ANTHROPIC_AUTH_TOKEN: "",
      ANTHROPIC_BASE_URL: "https://api.xiaomimimo.com/anthropic",
      API_TIMEOUT_MS: "3000000",
      ANTHROPIC_MODEL: "mimo-v2.6-pro-ultraspeed[1m]",
      ANTHROPIC_DEFAULT_OPUS_MODEL: "mimo-v2.6-pro-ultraspeed[1m]",
      ANTHROPIC_DEFAULT_SONNET_MODEL: "mimo-v2.6-pro-ultraspeed[1m]",
      ANTHROPIC_DEFAULT_FABLE_MODEL: "mimo-v2.6-pro-ultraspeed[1m]",
      ANTHROPIC_DEFAULT_HAIKU_MODEL: "mimo-v2.6-flash[1m]",
      CLAUDE_CODE_SUBAGENT_MODEL: "mimo-v2.6-flash[1m]",
      CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
    },
    includeCoAuthoredBy: false,
    alwaysThinkingEnabled: false,
  },
};

export const MIMO_TOKEN: ProviderTemplate = {
  name: "mimo-token",
  displayName: "Xiaomi MiMo (Token Plan)",
  description: "MiMo-V2.6-Pro and MiMo-V2.6-Flash via the Xiaomi Token Plan, with CN, SG, and EU regional endpoints",
  settings: {
    env: {
      ANTHROPIC_AUTH_TOKEN: "",
      ANTHROPIC_BASE_URL: "https://token-plan-cn.xiaomimimo.com/anthropic",
      API_TIMEOUT_MS: "3000000",
      ANTHROPIC_MODEL: "mimo-v2.6-pro[1m]",
      ANTHROPIC_DEFAULT_OPUS_MODEL: "mimo-v2.6-pro[1m]",
      ANTHROPIC_DEFAULT_SONNET_MODEL: "mimo-v2.6-pro[1m]",
      ANTHROPIC_DEFAULT_FABLE_MODEL: "mimo-v2.6-pro[1m]",
      ANTHROPIC_DEFAULT_HAIKU_MODEL: "mimo-v2.6-flash[1m]",
      CLAUDE_CODE_SUBAGENT_MODEL: "mimo-v2.6-flash[1m]",
      CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
    },
    includeCoAuthoredBy: false,
    alwaysThinkingEnabled: false,
  },
};

export const MIMO_TOKEN_ULTRASPEED: ProviderTemplate = {
  name: "mimo-token-ultraspeed",
  displayName: "Xiaomi MiMo (Token Plan Ultraspeed)",
  description:
    "MiMo-V2.6-Pro-Ultraspeed (up to 20x faster) and MiMo-V2.6-Flash via Xiaomi Token Plan — 10x credit cost, Pro or Max tiers only",
  warning:
    "High cost & tier limit: mimo-v2.6-pro-ultraspeed consumes 10x credits vs standard V2.6-Pro and requires Token Plan Pro or Max (not Lite or Standard).",
  settings: {
    env: {
      ANTHROPIC_AUTH_TOKEN: "",
      ANTHROPIC_BASE_URL: "https://token-plan-cn.xiaomimimo.com/anthropic",
      API_TIMEOUT_MS: "3000000",
      ANTHROPIC_MODEL: "mimo-v2.6-pro-ultraspeed[1m]",
      ANTHROPIC_DEFAULT_OPUS_MODEL: "mimo-v2.6-pro-ultraspeed[1m]",
      ANTHROPIC_DEFAULT_SONNET_MODEL: "mimo-v2.6-pro-ultraspeed[1m]",
      ANTHROPIC_DEFAULT_FABLE_MODEL: "mimo-v2.6-pro-ultraspeed[1m]",
      ANTHROPIC_DEFAULT_HAIKU_MODEL: "mimo-v2.6-flash[1m]",
      CLAUDE_CODE_SUBAGENT_MODEL: "mimo-v2.6-flash[1m]",
      CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
    },
    includeCoAuthoredBy: false,
    alwaysThinkingEnabled: false,
  },
};

export const MIMO_TOKEN_REGIONS: Record<string, ProviderRegion> = {
  cn: {
    label: "China",
    baseUrl: "https://token-plan-cn.xiaomimimo.com/anthropic",
  },
  sgp: {
    label: "Singapore",
    baseUrl: "https://token-plan-sgp.xiaomimimo.com/anthropic",
  },
  ams: {
    label: "Europe",
    baseUrl: "https://token-plan-ams.xiaomimimo.com/anthropic",
  },
};
