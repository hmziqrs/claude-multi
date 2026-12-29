export const LEGACY_ENV_DEFAULTS: Readonly<Record<string, Partial<Record<string, readonly string[]>>>> = {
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
