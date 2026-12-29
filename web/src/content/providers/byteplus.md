---
title: "BytePlus ModelArk Provider for Claude Code"
description: "Run Claude Code with ByteDance Seed models on the BytePlus ModelArk Agent Plan. 256K context, plans from $10 a month."
provider: "byteplus"
tagline: "ByteDance Seed models on a monthly plan"
setupCommand: "claude-multi add byteplus"
useCases:
  - "Everyday coding on a fixed monthly budget"
  - "Frontend and full-stack work"
  - "Background tasks on a small model"
pricing: "Agent Plan subscription from $10/month"
order: 8
updated: 2026-12-11
---

The `byteplus` template connects Claude Code to the [BytePlus ModelArk Agent Plan](https://docs.byteplus.com/en/docs/ModelArk/agent-plan-personal-claude-code), ByteDance's international subscription. Seed 2.1 Turbo runs the main slots and Seed 2.0 Mini handles haiku and subagents.

## Model specs

| Role                         | Model                 | Context | Max output |
| ---------------------------- | --------------------- | ------- | ---------- |
| Primary, opus, sonnet, fable | `dola-seed-2.1-turbo` | 256K    | 256K       |
| Haiku, subagents             | `seed-2.0-mini`       | 256K    | 128K       |

The template sets `CLAUDE_CODE_MAX_CONTEXT_TOKENS` to 256000 and `CLAUDE_CODE_MAX_OUTPUT_TOKENS` to 128000. The plan also serves `deepseek-v4-pro` and `deepseek-v4.1-flash`. You can switch for a session with `/model`.

## Setup

1. Subscribe to the Agent Plan in the [BytePlus console](https://www.byteplus.com/en/product/modelark) and create its API key
2. Run the setup command and pick this template:

```sh
claude-multi add byteplus
```

3. Paste your API key when prompted

## Pricing details

| Tier   | Price / month | Monthly quota (AFP) |
| ------ | ------------- | ------------------- |
| Small  | $10           | 10,000              |
| Medium | $50           | 50,000              |
| Large  | $150          | 150,000             |
| Max    | $500          | 500,000             |

Quotas also reset every 5 hours and every week. The plan is for AI coding tools only, and using its key elsewhere counts as abuse. Availability depends on your country and is decided at purchase.

BytePlus also sells a separate Coding Plan at `/api/coding`. This template does not use it.

## Related providers

- [StepFun](/providers/stepfun/) - Step 5 by subscription
- [Qwen](/providers/qwen/) - Token Plan from $6/month
- [DeepSeek](/providers/deepseek/) - pay-per-token, 1M context
