---
title: "Alibaba Qwen Provider for Claude Code"
description: "Run Claude Code with Qwen4-Max, Qwen3.7-Plus, and Qwen3.8-Flash on Alibaba Cloud Model Studio. 1M context, pay-as-you-go, Token Plan, or Coding Plan."
provider: "qwen"
tagline: "Qwen4-Max, Qwen3.7-Plus, and Qwen3.8-Flash with 1M context"
setupCommand: "claude-multi add qwen"
useCases:
  - "Full-stack web development"
  - "Code completion and generation"
  - "Testing and CI pipeline work"
  - "Multi-language codebase navigation"
pricing: "Pay-per-token via Alibaba Cloud Model Studio"
order: 6
updated: 2026-12-11
---

Alibaba Cloud Model Studio offers Qwen4-Max (GA November 16, 2026) alongside Qwen3.7-Plus and Qwen3.8-Flash for text and coding work. The pay-as-you-go `qwen` template maps those three models across the Claude Code roles. The Anthropic-compatible endpoint at `dashscope-intl.aliyuncs.com/apps/anthropic` accepts the models directly.

## Model specs

| Role                 | Model           | Context | Max output                        |
| -------------------- | --------------- | ------- | --------------------------------- |
| Primary, opus, fable | `qwen4-max`     | 1M      | 131K non-thinking / 262K combined |
| Sonnet               | `qwen3.7-plus`  | 1M      | 131K                              |
| Haiku, subagents     | `qwen3.8-flash` | 1M      | 131K                              |

Qwen4-Max is Alibaba's current flagship model (GA November 16, 2026), with a 1M context window and up to 131K non-thinking output or 262K combined thinking and response output. It replaces `qwen3.8-max` in the primary, opus, and fable slots. Qwen3.7-Plus stays in the sonnet slot as the balanced model for general coding, tool use, and vision-language work. Qwen3.8-Flash stays in the haiku and subagent slots as the cheapest tier and supports both OpenAI and Anthropic protocols.

The current [Anthropic-compatible model matrix](https://www.alibabacloud.com/help/en/model-studio/anthropic-api-messages) covers `qwen4-max`, `qwen3.7-plus`, and `qwen3.8-flash` (with `qwen3.8-max` as the prior generation). It does not list `qwen3-coder-next` or `qwen3-coder-plus`. Only `qwen3-coder-flash` remains as a legacy Coder model, so the old three-tier Coder setup is no longer current.

## What the template pins

| Role                 | Model           |
| -------------------- | --------------- |
| Primary, opus, fable | `qwen4-max`     |
| Sonnet               | `qwen3.7-plus`  |
| Haiku, subagents     | `qwen3.8-flash` |

The template sets `CLAUDE_CODE_MAX_CONTEXT_TOKENS` to 983616, `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` to 75, `CLAUDE_CODE_MAX_OUTPUT_TOKENS` to 128000, and `MAX_THINKING_TOKENS` to 16000. It does not set a reasoning effort level.

983616 is the thinking-mode input limit on the model cards, not an endpoint cap. Qwen4-Max supports 131K non-thinking / 262K combined output, and Qwen3.7-Plus and Qwen3.8-Flash list 131072 output. Claude Code caps output at 128,000 for an unrecognized model ID, which is why the template sets 128000.

## Template status: current

The current template uses `qwen4-max` for primary, opus, and fable, `qwen3.7-plus` for sonnet, and `qwen3.8-flash` for haiku and subagents. Existing pay-as-you-go instances on `qwen3.8-max` upgrade with `claude-multi doctor fix`. The Coding Plan template (`qwen-coding`) is unchanged and uses `qwen3.7-plus` in every slot, including fable, with the same context and output variables. No manual edit is needed after `claude-multi add qwen` or `claude-multi add qwen-coding`.

## Setup

1. Create an Alibaba Cloud account and open [Model Studio](https://www.alibabacloud.com/en/product/modelstudio)
2. Generate an API key for the international endpoint
3. Run the setup command:

```sh
claude-multi add qwen
```

4. Paste your API key when prompted

The template configures `dashscope-intl.aliyuncs.com`. Mainland China accounts use the cn-beijing hosts shown in the Model Studio console.

## Pay-as-you-go, Token Plan, or Coding Plan

Alibaba sells three routes, and each uses its own host and key:

| Route         | Template      | Anthropic base URL                                                   |
| ------------- | ------------- | -------------------------------------------------------------------- |
| Pay-as-you-go | `qwen`        | `https://dashscope-intl.aliyuncs.com/apps/anthropic`                 |
| Token Plan    | `qwen-token`  | `https://token-plan.ap-southeast-1.maas.aliyuncs.com/apps/anthropic` |
| Coding Plan   | `qwen-coding` | `https://coding-intl.dashscope.aliyuncs.com/apps/anthropic`          |

Pay-as-you-go maps `qwen4-max`, `qwen3.7-plus`, and `qwen3.8-flash` across the roles. Coding Plan maps `qwen3.7-plus` to every slot. Pick the template that matches your account type. Keys and quotas are separate for each route.

### Token Plan

The [Token Plan](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) is a monthly credit subscription. The `qwen-token` template uses the same models as `qwen`: Qwen4-Max, Qwen3.7-Plus, and Qwen3.8-Flash. Keys start with `sk-sp-`.

| Tier      | Price / month | Credits |
| --------- | ------------- | ------- |
| Lite      | $6            | 20,000  |
| Essential | $10           | 45,000  |
| Standard  | $18           | 80,000  |
| Pro       | $43           | 200,000 |

Every tier includes the same models. The plan runs in the Singapore region and is for interactive coding tools only. Scripts, backends, and batch calls can get your key banned.

### Coding Plan

Alibaba now calls the Coding Plan legacy. Its Lite tier is closed, and Pro is sold in limited numbers.

The Coding Plan is $50/month. Quotas are 6,000 requests per 5 hours, 45,000 per week, and 90,000 per month. Those are request caps, not token caps. The plan is for interactive use in coding tools, so do not point it at automated scripts or a backend service.

The plan has a coverage limit. Among current Qwen models, it supports `qwen3.7-plus`. `qwen4-max` and the `qwen3.8-*` models (`qwen3.8-max`, `qwen3.8-flash`) are not supported on the Coding Plan. Older Qwen options on the supported list are `qwen3.6-plus` and `qwen3.5-plus`. This is a plan-coverage limit, not an endpoint limit: the pay-as-you-go route accepts `qwen4-max` and the 3.8 models through its own Anthropic host.

The template sets a 983616 context window for all three Qwen templates. If your Coding Plan rejects requests above 200K, lower `CLAUDE_CODE_MAX_CONTEXT_TOKENS` to `200000` in the instance settings. The plan's request quotas and context limits can change, so check the console before a long session.

## Pricing details

Qwen is pay-per-token on the standard route and a monthly subscription on the Coding Plan route. Reference Singapore rates for the Qwen lineup:

| Model                          | Input / 1M       | Output / 1M      |
| ------------------------------ | ---------------- | ---------------- |
| Qwen4-Max                      | See Model Studio | See Model Studio |
| Qwen3.7-Plus, up to 256K input | $0.40            | $1.60            |
| Qwen3.7-Plus, above 256K input | $1.20            | $4.80            |
| Qwen3.8-Flash                  | $0.15            | $0.47            |

Standard rates vary by region. Singapore, Beijing, Frankfurt, Tokyo, and the US each have their own price sheet. Qwen3.7-Plus prices input by length band, with the higher rate above 256K input tokens. Qwen3.8-Flash uses one rate at every input length.

Cache reads cost less than fresh input, and batch file jobs are discounted on some models and regions. Check [Alibaba Cloud Model Studio](https://www.alibabacloud.com/help/en/model-studio/models) for current regional rates, including Qwen4-Max. The template's per-token cost depends on the model IDs you use and the region your key belongs to.

## Where it fits

The Qwen template is a full 1M-context setup. Qwen4-Max handles complex reasoning and long-horizon coding, Qwen3.7-Plus covers most everyday work, and Qwen3.8-Flash handles completion and simple edits.

The Coding Plan is a fixed monthly route for interactive Claude Code use, but it stops at `qwen3.7-plus` among current Qwen models. If you need Qwen4-Max or Qwen3.8-Flash, use the Token Plan or pay-as-you-go. If you have an older config that still names Qwen3-Coder-Next or Qwen3-Coder-Plus, move it to the current IDs; those two models are not on the Anthropic-compatible matrix.

## Related providers

- [DeepSeek](/providers/deepseek/) - pay-per-token, 1M context
- [GLM](/providers/glm/) - subscription plan, also a Chinese provider
- [MiniMax](/providers/minimax/) - 1M context, flat per-token pricing
