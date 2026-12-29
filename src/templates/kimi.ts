import type { ProviderTemplate } from "./types";

export const KIMI: ProviderTemplate = {
  name: "kimi",
  displayName: "Moonshot Kimi",
  description: "Kimi K3.1 Pro via moonshot.ai, pay-per-token with a 1M context window and standard-speed inference",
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
};

export const KIMI_HIGHSPEED: ProviderTemplate = {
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
};

export const KIMI_CODE: ProviderTemplate = {
  name: "kimi-code",
  displayName: "Kimi Code (membership)",
  description: "Kimi K3.1 Pro via a Kimi Code membership, with the 256K context window every paid coding tier includes",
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
};
