import type { ProviderTemplate } from "./types";

export const GLM: ProviderTemplate = {
  name: "glm",
  displayName: "GLM Coding Plan",
  description:
    "GLM-5.4 and GLM-5.3-Flash via the z.ai Coding Plan, with GLM-5.4 for main work and Flash for background tasks",
  settings: {
    env: {
      ANTHROPIC_AUTH_TOKEN: "",
      ANTHROPIC_BASE_URL: "https://api.z.ai/api/anthropic",
      API_TIMEOUT_MS: "3000000",
      ANTHROPIC_MODEL: "glm-5.4[1m]",
      ANTHROPIC_DEFAULT_OPUS_MODEL: "glm-5.4[1m]",
      ANTHROPIC_DEFAULT_SONNET_MODEL: "glm-5.4[1m]",
      ANTHROPIC_DEFAULT_FABLE_MODEL: "glm-5.4[1m]",
      ANTHROPIC_DEFAULT_HAIKU_MODEL: "glm-5.3-flash[1m]",
      CLAUDE_CODE_MAX_CONTEXT_TOKENS: "1000000",
      CLAUDE_CODE_AUTO_COMPACT_WINDOW: "1000000",
      CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
      CLAUDE_CODE_EFFORT_LEVEL: "max",
      CLAUDE_CODE_ALWAYS_ENABLE_EFFORT: "1",
      MAX_THINKING_TOKENS: "8000",
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
    },
    includeCoAuthoredBy: false,
    alwaysThinkingEnabled: false,
  },
};

export const DEEPSEEK: ProviderTemplate = {
  name: "deepseek",
  displayName: "DeepSeek",
  description: "DeepSeek-V4.1-Flash for main work and subagents, with V4-Pro available as a custom model option",
  settings: {
    env: {
      ANTHROPIC_AUTH_TOKEN: "",
      ANTHROPIC_BASE_URL: "https://api.deepseek.com/anthropic",
      API_TIMEOUT_MS: "3000000",
      ANTHROPIC_MODEL: "deepseek-flash[1m]",
      ANTHROPIC_DEFAULT_OPUS_MODEL: "deepseek-flash[1m]",
      ANTHROPIC_DEFAULT_SONNET_MODEL: "deepseek-flash[1m]",
      ANTHROPIC_DEFAULT_FABLE_MODEL: "deepseek-flash[1m]",
      ANTHROPIC_DEFAULT_HAIKU_MODEL: "deepseek-flash",
      CLAUDE_CODE_SUBAGENT_MODEL: "deepseek-flash",
      CLAUDE_CODE_AUTO_COMPACT_WINDOW: "786432",
      CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
      CLAUDE_CODE_EFFORT_LEVEL: "max",
      CLAUDE_CODE_ALWAYS_ENABLE_EFFORT: "1",
      MAX_THINKING_TOKENS: "32000",
    },
    includeCoAuthoredBy: false,
    alwaysThinkingEnabled: false,
  },
};

export const STEPFUN: ProviderTemplate = {
  name: "stepfun",
  displayName: "StepFun Step Plan",
  description: "Step 5 via the StepFun Step Plan, a monthly credit subscription with a 1M context window",
  settings: {
    env: {
      ANTHROPIC_AUTH_TOKEN: "",
      ANTHROPIC_BASE_URL: "https://api.stepfun.ai/step_plan",
      API_TIMEOUT_MS: "3000000",
      ANTHROPIC_MODEL: "step-5",
      ANTHROPIC_DEFAULT_OPUS_MODEL: "step-5",
      ANTHROPIC_DEFAULT_SONNET_MODEL: "step-5",
      ANTHROPIC_DEFAULT_FABLE_MODEL: "step-5",
      ANTHROPIC_DEFAULT_HAIKU_MODEL: "step-5",
      CLAUDE_CODE_SUBAGENT_MODEL: "step-5",
      CLAUDE_CODE_MAX_CONTEXT_TOKENS: "1000000",
      CLAUDE_CODE_AUTO_COMPACT_WINDOW: "1000000",
      CLAUDE_CODE_MAX_OUTPUT_TOKENS: "64000",
    },
    includeCoAuthoredBy: false,
    alwaysThinkingEnabled: false,
  },
};

export const BYTEPLUS: ProviderTemplate = {
  name: "byteplus",
  displayName: "BytePlus ModelArk Agent Plan",
  description:
    "ByteDance Seed 2.1 Turbo and Seed 2.0 Mini via the BytePlus ModelArk Agent Plan, with a 256K context window",
  settings: {
    env: {
      ANTHROPIC_AUTH_TOKEN: "",
      ANTHROPIC_BASE_URL: "https://ark.ap-southeast.bytepluses.com/api/plan",
      API_TIMEOUT_MS: "3000000",
      ANTHROPIC_MODEL: "dola-seed-2.1-turbo",
      ANTHROPIC_DEFAULT_OPUS_MODEL: "dola-seed-2.1-turbo",
      ANTHROPIC_DEFAULT_SONNET_MODEL: "dola-seed-2.1-turbo",
      ANTHROPIC_DEFAULT_FABLE_MODEL: "dola-seed-2.1-turbo",
      ANTHROPIC_DEFAULT_HAIKU_MODEL: "seed-2.0-mini",
      CLAUDE_CODE_SUBAGENT_MODEL: "seed-2.0-mini",
      CLAUDE_CODE_MAX_CONTEXT_TOKENS: "256000",
      CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
    },
    includeCoAuthoredBy: false,
    alwaysThinkingEnabled: false,
  },
};

export const LONGCAT: ProviderTemplate = {
  name: "longcat",
  displayName: "Meituan LongCat",
  description: "LongCat-2.5 via longcat.chat, pay-per-token with a 1M context window",
  settings: {
    env: {
      ANTHROPIC_AUTH_TOKEN: "",
      ANTHROPIC_BASE_URL: "https://api.longcat.chat/anthropic",
      API_TIMEOUT_MS: "3000000",
      ANTHROPIC_MODEL: "LongCat-2.5",
      ANTHROPIC_DEFAULT_OPUS_MODEL: "LongCat-2.5",
      ANTHROPIC_DEFAULT_SONNET_MODEL: "LongCat-2.5",
      ANTHROPIC_DEFAULT_FABLE_MODEL: "LongCat-2.5",
      ANTHROPIC_DEFAULT_HAIKU_MODEL: "LongCat-2.5",
      CLAUDE_CODE_SUBAGENT_MODEL: "LongCat-2.5",
      CLAUDE_CODE_MAX_CONTEXT_TOKENS: "1000000",
      CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
    },
    includeCoAuthoredBy: false,
    alwaysThinkingEnabled: false,
  },
};
