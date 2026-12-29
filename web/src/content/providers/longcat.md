---
title: "Meituan LongCat Provider for Claude Code"
description: "Run Claude Code with LongCat-2.5 from Meituan. 1M context at $0.30 input and $1.20 output per million tokens."
provider: "longcat"
tagline: "Low-cost 1M context, pay per token"
setupCommand: "claude-multi add longcat"
useCases:
  - "Long-context work at low cost"
  - "Sessions that reuse a large cached context"
  - "Routine coding and refactoring"
pricing: "Pay-per-token via longcat.chat"
order: 12
updated: 2026-12-11
---

The `longcat` template connects Claude Code to [Meituan's LongCat API](https://longcat.chat/platform/docs/claude-code). LongCat-2.5 fills every slot because it is the only model on the endpoint.

## Model specs

| Role      | Model         | Context | Max output |
| --------- | ------------- | ------- | ---------- |
| All slots | `LongCat-2.5` | 1M      | 262K       |

The template sets `CLAUDE_CODE_MAX_CONTEXT_TOKENS` to 1000000 and `CLAUDE_CODE_MAX_OUTPUT_TOKENS` to 128000, which is Claude Code's cap for a model it does not recognize.

## Setup

1. Sign up at [longcat.chat](https://longcat.chat/platform/) and create an API key
2. Run the setup command and pick this template:

```sh
claude-multi add longcat
```

3. Paste your API key when prompted

## Pricing details

| Type         | Price / 1M tokens |
| ------------ | ----------------- |
| Input        | $0.30             |
| Cached input | $0.006            |
| Output       | $1.20             |

LongCat marks these as limited-time prices. Cached input costs 2% of fresh input, so long sessions stay cheap.

## Related providers

- [DeepSeek](/providers/deepseek/) - pay-per-token, 1M context
- [MiMo](/providers/mimo/) - low-cost multimodal
- [MiniMax](/providers/minimax/) - pay-per-token, 1M context
