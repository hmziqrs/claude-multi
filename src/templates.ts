import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { TUNABLE_ENV_VARS } from "@/constants/env";

export type AuthEnvVar = "ANTHROPIC_AUTH_TOKEN" | "ANTHROPIC_API_KEY";

export interface ProviderTemplate {
  name: string;
  displayName: string;
  description: string;
  warning?: string;
  authEnvVar?: AuthEnvVar;
  settings: {
    env: Record<string, string>;
    includeCoAuthoredBy: boolean;
    alwaysThinkingEnabled: boolean;
  };
}

const PROVIDER_COMMON_ENV: Record<string, string> = {};

const PROVIDER_TEMPLATES: Record<string, ProviderTemplate> = {
  glm: {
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
  },
  minimax: {
    name: "minimax",
    displayName: "MiniMax",
    description:
      "MiniMax-M4 for main work and M3.1-Flash for background tasks, with 1M context, native multimodal input, and flat per-token pricing",
    settings: {
      env: {
        ANTHROPIC_AUTH_TOKEN: "",
        ANTHROPIC_BASE_URL: "https://api.minimax.io/anthropic",
        API_TIMEOUT_MS: "3000000",
        CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
        ANTHROPIC_MODEL: "MiniMax-M4[1m]",
        ANTHROPIC_DEFAULT_OPUS_MODEL: "MiniMax-M4[1m]",
        ANTHROPIC_DEFAULT_SONNET_MODEL: "MiniMax-M4[1m]",
        ANTHROPIC_DEFAULT_FABLE_MODEL: "MiniMax-M4[1m]",
        ANTHROPIC_DEFAULT_HAIKU_MODEL: "MiniMax-M3.1-Flash[1m]",
        CLAUDE_CODE_SUBAGENT_MODEL: "MiniMax-M3.1-Flash[1m]",
        CLAUDE_CODE_AUTO_COMPACT_WINDOW: "524288",
        CLAUDE_CODE_EFFORT_LEVEL: "max",
        CLAUDE_CODE_ALWAYS_ENABLE_EFFORT: "1",
        CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
      },
      includeCoAuthoredBy: false,
      alwaysThinkingEnabled: false,
    },
  },
  "minimax-highspeed": {
    name: "minimax-highspeed",
    displayName: "MiniMax (Highspeed)",
    description:
      "MiniMax-M4-Highspeed (~2-3x output speed) for main work and M3.1-Flash for background tasks, pay-per-token with a 1M context window",
    warning:
      "High cost: MiniMax-M4-Highspeed costs 2x standard M4 ($1.60/1M input, $6.20/1M output vs $0.80/$3.10) and is pay-as-you-go only, not available on the M Plan subscription. Haiku and subagents stay on standard speed.",
    settings: {
      env: {
        ANTHROPIC_AUTH_TOKEN: "",
        ANTHROPIC_BASE_URL: "https://api.minimax.io/anthropic",
        API_TIMEOUT_MS: "3000000",
        CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
        ANTHROPIC_MODEL: "MiniMax-M4-Highspeed[1m]",
        ANTHROPIC_DEFAULT_OPUS_MODEL: "MiniMax-M4-Highspeed[1m]",
        ANTHROPIC_DEFAULT_SONNET_MODEL: "MiniMax-M4-Highspeed[1m]",
        ANTHROPIC_DEFAULT_FABLE_MODEL: "MiniMax-M4-Highspeed[1m]",
        ANTHROPIC_DEFAULT_HAIKU_MODEL: "MiniMax-M3.1-Flash[1m]",
        CLAUDE_CODE_SUBAGENT_MODEL: "MiniMax-M3.1-Flash[1m]",
        CLAUDE_CODE_AUTO_COMPACT_WINDOW: "524288",
        CLAUDE_CODE_EFFORT_LEVEL: "max",
        CLAUDE_CODE_ALWAYS_ENABLE_EFFORT: "1",
        CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
      },
      includeCoAuthoredBy: false,
      alwaysThinkingEnabled: false,
    },
  },
  deepseek: {
    name: "deepseek",
    displayName: "DeepSeek",
    description:
      "DeepSeek-V4.1-Flash for main work and subagents, with V4-Pro available as a custom model option",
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
  },
  mimo: {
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
  },
  "mimo-ultraspeed": {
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
  },
  "mimo-token": {
    name: "mimo-token",
    displayName: "Xiaomi MiMo (Token Plan)",
    description:
      "MiMo-V2.6-Pro and MiMo-V2.6-Flash via the Xiaomi Token Plan, with CN, SG, and EU regional endpoints",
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
  },
  "mimo-token-ultraspeed": {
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
  },
  kimi: {
    name: "kimi",
    displayName: "Moonshot Kimi",
    description:
      "Kimi K3.1 Pro via moonshot.ai, pay-per-token with a 1M context window and standard-speed inference",
    settings: {
      env: {
        ANTHROPIC_AUTH_TOKEN: "",
        ANTHROPIC_BASE_URL: "https://api.moonshot.ai/anthropic",
        API_TIMEOUT_MS: "3000000",
        ANTHROPIC_MODEL: "kimi-k3.1-pro[1m]",
        ANTHROPIC_DEFAULT_OPUS_MODEL: "kimi-k3.1-pro[1m]",
        ANTHROPIC_DEFAULT_SONNET_MODEL: "kimi-k3.1-pro[1m]",
        ANTHROPIC_DEFAULT_FABLE_MODEL: "kimi-k3.1-pro[1m]",
        ANTHROPIC_DEFAULT_HAIKU_MODEL: "kimi-k3.1-pro[1m]",
        CLAUDE_CODE_SUBAGENT_MODEL: "kimi-k3.1-pro[1m]",
        CLAUDE_CODE_AUTO_COMPACT_WINDOW: "1000000",
        CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
        CLAUDE_CODE_EFFORT_LEVEL: "max",
        CLAUDE_CODE_ALWAYS_ENABLE_EFFORT: "1",
        MAX_THINKING_TOKENS: "16000",
      },
      includeCoAuthoredBy: false,
      alwaysThinkingEnabled: false,
    },
  },
  "kimi-highspeed": {
    name: "kimi-highspeed",
    displayName: "Moonshot Kimi (Highspeed)",
    description:
      "Kimi K3.1 Pro Highspeed (2-3x faster) via moonshot.ai, with standard K3.1 Pro for haiku/subagents — 2x token cost ($4/$20 per 1M)",
    warning:
      "High cost: kimi-k3.1-pro-highspeed costs 2x standard K3.1 Pro ($4/1M input, $20/1M output vs $2/$10). Haiku and subagents stay on standard speed.",
    settings: {
      env: {
        ANTHROPIC_AUTH_TOKEN: "",
        ANTHROPIC_BASE_URL: "https://api.moonshot.ai/anthropic",
        API_TIMEOUT_MS: "3000000",
        ANTHROPIC_MODEL: "kimi-k3.1-pro-highspeed[1m]",
        ANTHROPIC_DEFAULT_OPUS_MODEL: "kimi-k3.1-pro-highspeed[1m]",
        ANTHROPIC_DEFAULT_SONNET_MODEL: "kimi-k3.1-pro-highspeed[1m]",
        ANTHROPIC_DEFAULT_FABLE_MODEL: "kimi-k3.1-pro-highspeed[1m]",
        ANTHROPIC_DEFAULT_HAIKU_MODEL: "kimi-k3.1-pro[1m]",
        CLAUDE_CODE_SUBAGENT_MODEL: "kimi-k3.1-pro[1m]",
        CLAUDE_CODE_AUTO_COMPACT_WINDOW: "1000000",
        CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
        CLAUDE_CODE_EFFORT_LEVEL: "max",
        CLAUDE_CODE_ALWAYS_ENABLE_EFFORT: "1",
        MAX_THINKING_TOKENS: "16000",
      },
      includeCoAuthoredBy: false,
      alwaysThinkingEnabled: false,
    },
  },
  qwen: {
    name: "qwen",
    displayName: "Qwen (Alibaba)",
    description:
      "Qwen4-Max, Qwen3.7-Plus, and Qwen3.8-Flash via Alibaba DashScope, pay-per-token API",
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
  },
  "qwen-coding": {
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
  },
  "qwen-token": {
    name: "qwen-token",
    displayName: "Qwen Token Plan (Alibaba)",
    description:
      "Qwen4-Max, Qwen3.7-Plus, and Qwen3.8-Flash via the Alibaba Token Plan, a monthly credit subscription",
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
  },
  "kimi-code": {
    name: "kimi-code",
    displayName: "Kimi Code (membership)",
    description:
      "Kimi K3.1 Pro via a Kimi Code membership, with the 256K context window every paid coding tier includes",
    authEnvVar: "ANTHROPIC_API_KEY",
    settings: {
      env: {
        ANTHROPIC_API_KEY: "",
        ANTHROPIC_BASE_URL: "https://api.kimi.ai/coding/",
        API_TIMEOUT_MS: "3000000",
        ANTHROPIC_MODEL: "k3.1-pro",
        ANTHROPIC_DEFAULT_OPUS_MODEL: "k3.1-pro",
        ANTHROPIC_DEFAULT_SONNET_MODEL: "k3.1-pro",
        ANTHROPIC_DEFAULT_FABLE_MODEL: "k3.1-pro",
        ANTHROPIC_DEFAULT_HAIKU_MODEL: "k3.1-pro",
        CLAUDE_CODE_SUBAGENT_MODEL: "k3.1-pro",
        CLAUDE_CODE_MAX_CONTEXT_TOKENS: "262144",
        CLAUDE_CODE_AUTO_COMPACT_WINDOW: "262144",
        CLAUDE_CODE_EFFORT_LEVEL: "high",
        CLAUDE_CODE_ALWAYS_ENABLE_EFFORT: "1",
      },
      includeCoAuthoredBy: false,
      alwaysThinkingEnabled: false,
    },
  },
  stepfun: {
    name: "stepfun",
    displayName: "StepFun Step Plan",
    description:
      "Step 5 via the StepFun Step Plan, a monthly credit subscription with a 1M context window",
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
  },
  byteplus: {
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
  },
  "opencode-go": {
    name: "opencode-go",
    displayName: "OpenCode Go",
    description:
      "Qwen4-Max, MiniMax-M4, and Qwen3.8-Flash via the OpenCode Go subscription, with a monthly allowance per model",
    settings: {
      env: {
        ANTHROPIC_AUTH_TOKEN: "",
        ANTHROPIC_BASE_URL: "https://opencode.ai/inference/go/anthropic",
        API_TIMEOUT_MS: "3000000",
        ANTHROPIC_MODEL: "qwen4-max",
        ANTHROPIC_DEFAULT_OPUS_MODEL: "qwen4-max",
        ANTHROPIC_DEFAULT_SONNET_MODEL: "minimax-m4",
        ANTHROPIC_DEFAULT_FABLE_MODEL: "qwen4-max",
        ANTHROPIC_DEFAULT_HAIKU_MODEL: "qwen3.8-flash",
        CLAUDE_CODE_SUBAGENT_MODEL: "qwen3.8-flash",
        CLAUDE_CODE_MAX_CONTEXT_TOKENS: "983616",
        CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
      },
      includeCoAuthoredBy: false,
      alwaysThinkingEnabled: false,
    },
  },
  openrouter: {
    name: "openrouter",
    displayName: "OpenRouter",
    description:
      "The latest Claude Fable, Opus, Sonnet, and Haiku models via OpenRouter, pay-per-token with one key",
    settings: {
      env: {
        ANTHROPIC_AUTH_TOKEN: "",
        ANTHROPIC_API_KEY: "",
        ANTHROPIC_BASE_URL: "https://openrouter.ai/api",
        API_TIMEOUT_MS: "3000000",
        ANTHROPIC_MODEL: "~anthropic/claude-opus-latest[1m]",
        ANTHROPIC_DEFAULT_OPUS_MODEL: "~anthropic/claude-opus-latest[1m]",
        ANTHROPIC_DEFAULT_SONNET_MODEL: "~anthropic/claude-sonnet-latest[1m]",
        ANTHROPIC_DEFAULT_FABLE_MODEL: "~anthropic/claude-fable-latest[1m]",
        ANTHROPIC_DEFAULT_HAIKU_MODEL: "~anthropic/claude-haiku-latest",
        CLAUDE_CODE_SUBAGENT_MODEL: "~anthropic/claude-opus-latest[1m]",
      },
      includeCoAuthoredBy: false,
      alwaysThinkingEnabled: false,
    },
  },
  "ollama-cloud": {
    name: "ollama-cloud",
    displayName: "Ollama Cloud",
    description:
      "GLM-5.4 and GLM-5.3-Flash via Ollama Cloud, pay-per-token or with monthly usage credits",
    settings: {
      env: {
        ANTHROPIC_AUTH_TOKEN: "",
        ANTHROPIC_API_KEY: "",
        ANTHROPIC_BASE_URL: "https://ollama.com",
        API_TIMEOUT_MS: "3000000",
        ANTHROPIC_MODEL: "glm-5.4",
        ANTHROPIC_DEFAULT_OPUS_MODEL: "glm-5.4",
        ANTHROPIC_DEFAULT_SONNET_MODEL: "glm-5.4",
        ANTHROPIC_DEFAULT_FABLE_MODEL: "glm-5.4",
        ANTHROPIC_DEFAULT_HAIKU_MODEL: "glm-5.3-flash",
        CLAUDE_CODE_SUBAGENT_MODEL: "glm-5.3-flash",
        CLAUDE_CODE_MAX_CONTEXT_TOKENS: "1000000",
        CLAUDE_CODE_MAX_OUTPUT_TOKENS: "128000",
      },
      includeCoAuthoredBy: false,
      alwaysThinkingEnabled: false,
    },
  },
  longcat: {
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
  },
};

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

export const MIMO_TOKEN_REGIONS: Record<string, { label: string; baseUrl: string }> = {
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

const PROVIDER_REGION_MAPS: Record<string, Record<string, { label: string; baseUrl: string }>> = {
  "mimo-token": MIMO_TOKEN_REGIONS,
  "mimo-token-ultraspeed": MIMO_TOKEN_REGIONS,
};

export function providerHasRegions(providerName: string): boolean {
  return providerName in PROVIDER_REGION_MAPS;
}

export function getProviderRegions(
  providerName: string,
): Record<string, { label: string; baseUrl: string }> | undefined {
  return PROVIDER_REGION_MAPS[providerName];
}

export function detectRegionFromBaseUrl(baseUrl: string): string | null {
  for (const regionMap of Object.values(PROVIDER_REGION_MAPS)) {
    for (const [regionCode, config] of Object.entries(regionMap)) {
      const escaped = config.baseUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`^${escaped}/?$`);
      if (regex.test(baseUrl)) {
        return regionCode;
      }
    }
  }
  return null;
}

export function resolveRegionTemplate(
  template: ProviderTemplate,
  region: string,
): ProviderTemplate {
  if (!providerHasRegions(template.name)) {
    return template;
  }

  const regionMap = PROVIDER_REGION_MAPS[template.name];
  const regionConfig = regionMap?.[region];
  if (!regionConfig) {
    throw new Error(
      `Unknown region '${region}' for ${template.name}. Available: ${regionMap ? Object.keys(regionMap).join(", ") : "none"}`,
    );
  }

  const resolved = structuredClone(template);
  resolved.settings.env.ANTHROPIC_BASE_URL = regionConfig.baseUrl;
  return resolved;
}

export function getAvailableProviders(): ProviderTemplate[] {
  return Object.values(PROVIDER_TEMPLATES);
}

export function getProviderTemplate(name: string): ProviderTemplate | undefined {
  return PROVIDER_TEMPLATES[name.toLowerCase()];
}

export function getAuthEnvVar(template: ProviderTemplate): AuthEnvVar {
  return template.authEnvVar ?? "ANTHROPIC_AUTH_TOKEN";
}

function withoutTrailingSlash(url: string): string {
  return url.endsWith("/") ? url.slice(0, -1) : url;
}

export function applyProviderTemplate(
  template: ProviderTemplate,
  apiKey: string,
): Record<string, unknown> {
  const settings = structuredClone(template.settings);
  settings.env = { ...PROVIDER_COMMON_ENV, ...settings.env };
  settings.env[getAuthEnvVar(template)] = apiKey;
  return settings;
}

export function getProviderByBaseUrl(baseUrl: string): string | null {
  const normalizedBaseUrl = withoutTrailingSlash(baseUrl);

  for (const [name, template] of Object.entries(PROVIDER_TEMPLATES)) {
    const templateUrl = template.settings.env.ANTHROPIC_BASE_URL;
    if (!templateUrl) continue;

    if (providerHasRegions(name)) continue;

    if (normalizedBaseUrl === withoutTrailingSlash(templateUrl)) return name;
  }

  const regionCode = detectRegionFromBaseUrl(normalizedBaseUrl);
  if (regionCode) {
    return "mimo-token";
  }

  return null;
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
    if (provider === "minimax" && model.startsWith("MiniMax-M4-Highspeed")) {
      return "minimax-highspeed";
    }
    if (provider === "kimi" && model.startsWith("kimi-k3.1-pro-highspeed")) {
      return "kimi-highspeed";
    }
    if (provider === "mimo" && model.startsWith("mimo-v2.6-pro-ultraspeed")) {
      return "mimo-ultraspeed";
    }
    if (provider === "mimo-token" && model.startsWith("mimo-v2.6-pro-ultraspeed")) {
      return "mimo-token-ultraspeed";
    }

    return provider;
  } catch {
    return null;
  }
}

export const LEGACY_ENV_DEFAULTS: Readonly<
  Record<string, Partial<Record<string, readonly string[]>>>
> = {
  glm: {
    MAX_OUTPUT_TOKENS: ["64000", "128000"],
    CLAUDE_CODE_AUTO_COMPACT_WINDOW: ["131072"],
    CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: ["75"],
    CLAUDE_CODE_EFFORT_LEVEL: ["high"],
  },
  minimax: {
    MAX_OUTPUT_TOKENS: ["64000", "512000"],
  },
  deepseek: {
    MAX_OUTPUT_TOKENS: ["128000", "384000"],
  },
  mimo: {
    MAX_OUTPUT_TOKENS: ["128000"],
  },
  "mimo-ultraspeed": {
    MAX_OUTPUT_TOKENS: ["128000"],
  },
  "mimo-token": {
    MAX_OUTPUT_TOKENS: ["128000"],
  },
  "mimo-token-ultraspeed": {
    MAX_OUTPUT_TOKENS: ["128000"],
  },
  kimi: {
    MAX_OUTPUT_TOKENS: ["65536", "131072"],
    CLAUDE_CODE_AUTO_COMPACT_WINDOW: ["262144"],
    CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: ["75"],
  },
  "kimi-highspeed": {
    MAX_OUTPUT_TOKENS: ["65536", "131072"],
    CLAUDE_CODE_AUTO_COMPACT_WINDOW: ["262144"],
    CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: ["75"],
  },
  qwen: {
    MAX_OUTPUT_TOKENS: ["65536"],
    CLAUDE_CODE_AUTO_COMPACT_WINDOW: ["131072"],
    CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: ["75"],
  },
  "qwen-coding": {
    MAX_OUTPUT_TOKENS: ["65536"],
    CLAUDE_CODE_AUTO_COMPACT_WINDOW: ["131072"],
    CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: ["75"],
  },
};

export type TunableEnvPolicy = "preserve-custom" | "overwrite-legacy-defaults";

const STALE_ENV_VARS = new Set([
  "ANTHROPIC_SMALL_FAST_MODEL",
  "CLAUDE_CODE_SUBAGENT_MODEL",
  "ENABLE_THINKING",
  "REASONING_EFFORT",
  "ENABLE_STREAMING",
]);

export interface ProviderEnvSyncOptions {
  providerTemplate?: string;
  providerRegion?: string;
  tunablePolicy?: TunableEnvPolicy;
  dryRun?: boolean;
}

export type ProviderEnvSyncStatus = "synced" | "unchanged" | "skipped";

export interface ProviderEnvSyncResult {
  status: ProviderEnvSyncStatus;
  providerName: string | null;
  region: string | null;
  reason?: "no-settings" | "unknown-provider";
}

function isLegacyDefault(providerName: string, key: string, value: string): boolean {
  return (LEGACY_ENV_DEFAULTS[providerName]?.[key] ?? []).includes(value);
}

export function syncProviderEnvToSettings(
  configDir: string,
  options: ProviderEnvSyncOptions = {},
): ProviderEnvSyncResult {
  const providerName = options.providerTemplate ?? detectProvider(configDir);
  if (!providerName) {
    return { status: "skipped", providerName: null, region: null, reason: "unknown-provider" };
  }

  let template = getProviderTemplate(providerName);
  if (!template) {
    return { status: "skipped", providerName, region: null, reason: "unknown-provider" };
  }

  const settingsFile = join(configDir, "settings.json");
  if (!existsSync(settingsFile)) {
    return { status: "skipped", providerName, region: null, reason: "no-settings" };
  }

  const existing = JSON.parse(readFileSync(settingsFile, "utf-8")) as Record<string, unknown>;
  const before = JSON.stringify(existing, null, 2);
  const existingEnv = (existing.env as Record<string, string>) ?? {};
  const authEnvVar = getAuthEnvVar(template);
  const apiKey = existingEnv[authEnvVar] ?? "";
  const existingBaseUrl = existingEnv.ANTHROPIC_BASE_URL;

  let region: string | null = null;
  if (providerHasRegions(providerName)) {
    const providerRegions = getProviderRegions(providerName);
    const detectedRegion = detectRegionFromBaseUrl(existingBaseUrl ?? "") ?? options.providerRegion;
    if (detectedRegion && providerRegions && detectedRegion in providerRegions) {
      template = resolveRegionTemplate(template, detectedRegion);
      region = detectedRegion;
    }
  }

  const templateSettings = structuredClone(template.settings);
  const templateEnv = templateSettings.env as Record<string, string>;
  const newEnv: Record<string, string> = { ...templateEnv, [authEnvVar]: apiKey };

  const legacyOutput = existingEnv.MAX_OUTPUT_TOKENS;
  if (
    legacyOutput &&
    !existingEnv.CLAUDE_CODE_MAX_OUTPUT_TOKENS &&
    !isLegacyDefault(providerName, "MAX_OUTPUT_TOKENS", legacyOutput)
  ) {
    newEnv.CLAUDE_CODE_MAX_OUTPUT_TOKENS = legacyOutput;
  }

  if (providerHasRegions(providerName) && region === null && existingBaseUrl) {
    newEnv.ANTHROPIC_BASE_URL = existingBaseUrl;
  }

  const policy = options.tunablePolicy ?? "preserve-custom";
  for (const key of TUNABLE_ENV_VARS) {
    if (!(key in existingEnv)) continue;
    const value = existingEnv[key]!;
    if (value === templateEnv[key]) continue;
    if (policy === "overwrite-legacy-defaults" && isLegacyDefault(providerName, key, value))
      continue;
    newEnv[key] = value;
  }

  const merged = { ...existingEnv, ...newEnv };
  delete merged.MAX_OUTPUT_TOKENS;

  for (const key of STALE_ENV_VARS) {
    if (!(key in templateEnv)) delete merged[key];
  }

  if (policy === "overwrite-legacy-defaults") {
    for (const [key, values] of Object.entries(LEGACY_ENV_DEFAULTS[providerName] ?? {})) {
      if (!(key in templateEnv) && key in merged && values?.includes(merged[key]!)) {
        delete merged[key];
      }
    }
  }

  existing.env = merged;
  existing.includeCoAuthoredBy = template.settings.includeCoAuthoredBy;
  existing.alwaysThinkingEnabled = template.settings.alwaysThinkingEnabled;

  const after = JSON.stringify(existing, null, 2);
  if (after !== before && !options.dryRun) {
    writeFileSync(settingsFile, after, "utf-8");
  }

  return { status: after !== before ? "synced" : "unchanged", providerName, region };
}

export function needsProviderTemplateSync(
  configDir: string,
  options: Omit<ProviderEnvSyncOptions, "dryRun"> = {},
): boolean {
  try {
    const result = syncProviderEnvToSettings(configDir, {
      ...options,
      tunablePolicy: options.tunablePolicy ?? "overwrite-legacy-defaults",
      dryRun: true,
    });
    return (
      result.status === "synced" ||
      (result.region !== null &&
        result.providerName !== null &&
        result.region !== options.providerRegion)
    );
  } catch {
    return false;
  }
}
