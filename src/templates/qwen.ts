import type { ProviderTemplate } from "./types";

export const QWEN: ProviderTemplate = {
  name: "qwen",
  displayName: "Qwen (Alibaba)",
  description: "Qwen4-Max, Qwen3.7-Plus, and Qwen3.8-Flash via Alibaba DashScope, pay-per-token API",
  settings: {
    env: {
      ANTHROPIC_AUTH_TOKEN: "",
      ANTHROPIC_BASE_URL: "https://dashscope-intl.aliyuncs.com/apps/anthropic",
      API_TIMEOUT_MS: "3000000",
      ANTHROPIC_MODEL: "qwen4-max",
      ANTHROPIC_DEFAULT_OPUS_MODEL: "qwen4-max",
      ANTHROPIC_DEFAULT_SONNET_MODEL: "qwen3.7-plus",
      ANTHROPIC_DEFAULT_FABLE_MODEL: "qwen4-max",
      ANTHROPIC_DEFAULT_HAIKU_MODEL: "qwen3.8-flash",
      CLAUDE_CODE_SUBAGENT_MODEL: "qwen3.8-flash",
      CLAUDE_CODE_MAX_CONTEXT_TOKENS: "983616",
      CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: "75",
      CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
      MAX_THINKING_TOKENS: "16000",
    },
    includeCoAuthoredBy: false,
    alwaysThinkingEnabled: false,
  },
};

export const QWEN_CODING: ProviderTemplate = {
  name: "qwen-coding",
  displayName: "Qwen Coding Plan (Alibaba)",
  description: "Qwen3.7-Plus via the Alibaba DashScope Coding Plan, with a 1M context window",
  settings: {
    env: {
      ANTHROPIC_AUTH_TOKEN: "",
      ANTHROPIC_BASE_URL: "https://coding-intl.dashscope.aliyuncs.com/apps/anthropic",
      API_TIMEOUT_MS: "3000000",
      ANTHROPIC_MODEL: "qwen3.7-plus",
      ANTHROPIC_DEFAULT_OPUS_MODEL: "qwen3.7-plus",
      ANTHROPIC_DEFAULT_SONNET_MODEL: "qwen3.7-plus",
      ANTHROPIC_DEFAULT_FABLE_MODEL: "qwen3.7-plus",
      ANTHROPIC_DEFAULT_HAIKU_MODEL: "qwen3.7-plus",
      CLAUDE_CODE_SUBAGENT_MODEL: "qwen3.7-plus",
      CLAUDE_CODE_MAX_CONTEXT_TOKENS: "983616",
      CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: "75",
      CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
      MAX_THINKING_TOKENS: "16000",
    },
    includeCoAuthoredBy: false,
    alwaysThinkingEnabled: false,
  },
};

export const QWEN_TOKEN: ProviderTemplate = {
  name: "qwen-token",
  displayName: "Qwen Token Plan (Alibaba)",
  description: "Qwen4-Max, Qwen3.7-Plus, and Qwen3.8-Flash via the Alibaba Token Plan, a monthly credit subscription",
  settings: {
    env: {
      ANTHROPIC_AUTH_TOKEN: "",
      ANTHROPIC_BASE_URL: "https://token-plan.ap-southeast-1.maas.aliyuncs.com/apps/anthropic",
      API_TIMEOUT_MS: "3000000",
      ANTHROPIC_MODEL: "qwen4-max",
      ANTHROPIC_DEFAULT_OPUS_MODEL: "qwen4-max",
      ANTHROPIC_DEFAULT_SONNET_MODEL: "qwen3.7-plus",
      ANTHROPIC_DEFAULT_FABLE_MODEL: "qwen4-max",
      ANTHROPIC_DEFAULT_HAIKU_MODEL: "qwen3.8-flash",
      CLAUDE_CODE_SUBAGENT_MODEL: "qwen3.8-flash",
      CLAUDE_CODE_MAX_CONTEXT_TOKENS: "983616",
      CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: "75",
      CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
      MAX_THINKING_TOKENS: "16000",
    },
    includeCoAuthoredBy: false,
    alwaysThinkingEnabled: false,
  },
};
