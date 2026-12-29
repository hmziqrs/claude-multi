---
title: "StepFun Step Plan Provider for Claude Code"
description: "Run Claude Code with Step 5 on the StepFun Step Plan. 1M context and monthly credit plans from $9.99."
provider: "stepfun"
tagline: "Step 5 with 1M context on a monthly credit plan"
setupCommand: "claude-multi add stepfun"
useCases:
  - "Long-context repository work"
  - "Agentic coding on a fixed monthly budget"
  - "Screenshot and UI debugging"
pricing: "Step Plan subscription from $9.99/month"
order: 7
updated: 2026-12-11
---

The `stepfun` template connects Claude Code to [StepFun's Step Plan](https://platform.stepfun.ai/docs/en/step-plan/overview), a monthly credit subscription. It uses Step 5 in every slot, which is the mapping in [StepFun's Claude Code guide](https://platform.stepfun.ai/docs/en/guides/developer/integrations/claude-code).

## Model specs

| Role      | Model    | Context | Max output |
| --------- | -------- | ------- | ---------- |
| All slots | `step-5` | 1M      | 64K        |

The template sets `CLAUDE_CODE_MAX_CONTEXT_TOKENS` and `CLAUDE_CODE_AUTO_COMPACT_WINDOW` to 1000000 and `CLAUDE_CODE_MAX_OUTPUT_TOKENS` to 64000. Step 3.7 Flash is cheaper, but its 256K window does not fit the 1M setting, so the template leaves it out.

## Setup

1. Subscribe to Step Plan at [platform.stepfun.ai](https://platform.stepfun.ai) and create an API key
2. Run the setup command and pick this template:

```sh
claude-multi add stepfun
```

3. Paste your API key when prompted

## Pricing details

| Tier       | Price / month | Credits |
| ---------- | ------------- | ------- |
| Flash Plus | $9.99         | 1,600M  |
| Flash Pro  | $29           | 8,000M  |
| Flash Max  | $59           | 20,000M |

About 7M credits equal $1. Step 5 uses credits twice as fast on weekdays from 09:00 to 12:00 and 14:00 to 18:00 UTC+8. Unused credits do not roll over.

The template uses `https://api.stepfun.ai/step_plan`, which draws on plan credits. StepFun's plain `https://api.stepfun.ai` endpoint is billed separately. The plan is for personal use in supported tools, and reselling or sharing it is not allowed.

## Related providers

- [Qwen](/providers/qwen/) - Token Plan from $6/month
- [BytePlus](/providers/byteplus/) - ByteDance Seed models by subscription
- [GLM](/providers/glm/) - Coding Plan subscription
