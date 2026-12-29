import { MINIMAX, MINIMAX_HIGHSPEED } from "./minimax";
import { MIMO, MIMO_ULTRASPEED, MIMO_TOKEN, MIMO_TOKEN_ULTRASPEED } from "./mimo";
import { KIMI, KIMI_HIGHSPEED, KIMI_CODE } from "./kimi";
import { QWEN, QWEN_CODING, QWEN_TOKEN } from "./qwen";
import { GLM, DEEPSEEK, STEPFUN, BYTEPLUS, LONGCAT } from "./direct";
import { OPENCODE_GO, OPENROUTER, OLLAMA_CLOUD } from "./gateways";
import type { ProviderTemplate } from "./types";

export const PROVIDER_TEMPLATES: Record<string, ProviderTemplate> = {
  glm: GLM,
  minimax: MINIMAX,
  "minimax-highspeed": MINIMAX_HIGHSPEED,
  deepseek: DEEPSEEK,
  mimo: MIMO,
  "mimo-ultraspeed": MIMO_ULTRASPEED,
  "mimo-token": MIMO_TOKEN,
  "mimo-token-ultraspeed": MIMO_TOKEN_ULTRASPEED,
  kimi: KIMI,
  "kimi-highspeed": KIMI_HIGHSPEED,
  qwen: QWEN,
  "qwen-coding": QWEN_CODING,
  "qwen-token": QWEN_TOKEN,
  "kimi-code": KIMI_CODE,
  stepfun: STEPFUN,
  byteplus: BYTEPLUS,
  "opencode-go": OPENCODE_GO,
  openrouter: OPENROUTER,
  "ollama-cloud": OLLAMA_CLOUD,
  longcat: LONGCAT,
};
