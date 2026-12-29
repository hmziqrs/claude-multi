import type { ProviderTemplate } from "./types";

export const OPENCODE_GO: ProviderTemplate = {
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
};

export const OPENROUTER: ProviderTemplate = {
  name: "openrouter",
  displayName: "OpenRouter",
  description: "The latest Claude Fable, Opus, Sonnet, and Haiku models via OpenRouter, pay-per-token with one key",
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
};

export const OLLAMA_CLOUD: ProviderTemplate = {
  name: "ollama-cloud",
  displayName: "Ollama Cloud",
  description: "GLM-5.4 and GLM-5.3-Flash via Ollama Cloud, pay-per-token or with monthly usage credits",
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
};
