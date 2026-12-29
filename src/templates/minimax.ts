import type { ProviderTemplate } from "./types";

export const MINIMAX: ProviderTemplate = {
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
};

export const MINIMAX_HIGHSPEED: ProviderTemplate = {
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
};
