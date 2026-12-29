---
title: "OpenCode Go Provider for Claude Code"
description: "Run Claude Code with Qwen4-Max, MiniMax-M4, and Qwen3.8-Flash on one OpenCode Go subscription for $10 a month."
provider: "opencode-go"
tagline: "Several coding models on one $10 subscription"
setupCommand: "claude-multi add opencode-go"
useCases:
  - "Trying several coding models with one key"
  - "Everyday coding on a fixed monthly budget"
  - "Background tasks on a small model"
pricing: "Subscription, $10/month"
order: 9
updated: 2026-12-18
---

[OpenCode Go](https://opencode.ai/docs/go/) is a subscription that serves models from several labs. OpenCode lists Claude Code as a validated client. The `opencode-go` template uses models that Go serves natively in Anthropic's format.

## Model specs

| Role                 | Model           | Context | Max output | Monthly allowance on Go |
| -------------------- | --------------- | ------- | ---------- | ----------------------- |
| Primary, opus, fable | `qwen4-max`     | 1M      | 262K       | $15                     |
| Sonnet               | `minimax-m4`    | 1M      | 262K       | $15                     |
| Haiku, subagents     | `qwen3.8-flash` | 1M      | 131K       | $30                     |

Each model has its own allowance. If you run out on Qwen4-Max, switch to `sonnet` with `/model` to draw on MiniMax-M4's separate allowance instead. Up to 20% of an allowance can be used in 5 hours and 50% in a week.

The template sets `CLAUDE_CODE_MAX_CONTEXT_TOKENS` to 983616 and `CLAUDE_CODE_MAX_OUTPUT_TOKENS` to 128000.

## Setup

1. Subscribe to Go at [opencode.ai](https://opencode.ai/docs/go/) and create an API key, which starts with `oc_sk_`
2. Run the setup command and pick this template:

```sh
claude-multi add opencode-go
```

3. Paste your API key when prompted

## Pricing details

Go costs $10/month and Go Plus costs $40/month. Usage past the allowance is billed to your Console credits if you turn on Extra Usage.

## Related providers

- [OpenRouter](/providers/openrouter/) - pay-per-token gateway
- [Qwen](/providers/qwen/) - Qwen4-Max direct from Alibaba
- [MiniMax](/providers/minimax/) - MiniMax-M4 direct
