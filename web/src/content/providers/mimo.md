---
title: "Xiaomi MiMo V2.6 Provider for Claude Code"
description: "Run Claude Code with MiMo-V2.6-Pro, V2.6-Pro-Ultraspeed, and V2.6-Flash via platform.xiaomimimo.com. 1M context, 128K output, multimodal input, pay-per-token or Token Plan."
provider: "mimo"
tagline: "1M context, multimodal input, standard or ultraspeed tiers"
setupCommand: "claude-multi add mimo"
useCases:
  - "Coding work where per-token cost is the constraint"
  - "Large-scale refactoring and code generation"
  - "Agentic workflows with image, video, or audio input"
  - "Teams working to a tight API budget"
pricing: "Pay-per-token via platform.xiaomimimo.com"
order: 4
updated: 2026-12-02
---

MiMo-V2.6-Pro is Xiaomi's flagship reasoning model, with a 1M token context window and support for text, image, video, and audio input. MiMo-V2.6-Pro-Ultraspeed runs the same flagship tier at up to 20x output speed for latency-sensitive work. MiMo-V2.6-Flash is the cheaper tier for high-volume work. All connect through Xiaomi's Anthropic-compatible endpoints directly.

> Template status: current. claude-multi ships four MiMo templates: standard `mimo` and `mimo-token` (`mimo-v2.6-pro[1m]` + `mimo-v2.6-flash[1m]`), plus `mimo-ultraspeed` and `mimo-token-ultraspeed` (`mimo-v2.6-pro-ultraspeed[1m]` for primary, opus, sonnet, and fable + `mimo-v2.6-flash[1m]` for haiku and subagents). Every template sets `CLAUDE_CODE_MAX_OUTPUT_TOKENS` to 128000 and `API_TIMEOUT_MS` to 3000000. Existing instances pick up updates with `claude-multi doctor fix`.

## Model specs

| Role                                                                     | Model                          | Context | Max output |
| ------------------------------------------------------------------------ | ------------------------------ | ------- | ---------- |
| `mimo`, `mimo-token`: primary, opus, sonnet, fable                       | `mimo-v2.6-pro[1m]`            | 1M      | 128K       |
| `mimo-ultraspeed`, `mimo-token-ultraspeed`: primary, opus, sonnet, fable | `mimo-v2.6-pro-ultraspeed[1m]` | 1M      | 128K       |
| All templates: fast (haiku, subagents)                                   | `mimo-v2.6-flash[1m]`          | 1M      | 128K       |

V2.6 Pro handles complex projects, long-horizon agent tasks, and multimodal analysis. V2.6 Pro Ultraspeed delivers up to 20x output speed for interactive sessions where latency matters more than cost, at 10x the per-token price or credit cost, on the real-time API only (no Batch API). V2.6 Flash handles high-frequency calls, large batch work, and subagent traffic across all four templates. All models output text only.

Xiaomi retired V2.5-Pro and V2.5 on October 21, 2026 at 10:00 UTC+8. The old IDs return errors, so a config created before that date will fail until the model names are changed.

## Upgrading from V2.5

If you created a MiMo instance before October 21, 2026, its settings still name the retired V2.5 IDs. Run:

```sh
claude-multi doctor check
claude-multi doctor fix
```

The sync replaces the model slots, adds `mimo-v2.6-flash[1m]` for subagents, and maps the Fable slot to Pro. Both `mimo` and `mimo-token` instances use the same model IDs; only the base URL and key differ. The `[1m]` suffix is a Claude Code context hint, not part of the vendor model name. It tells the client the real 1M window instead of the 200K default.

## Setup

1. Create an account at [platform.xiaomimimo.com](https://platform.xiaomimimo.com) and generate an API key
2. Run the setup command (pay-per-token standard or ultraspeed):

```sh
claude-multi add mimo
# Or for up to 20x output speed on main slots (10x per-token cost):
claude-multi add mimo-ultraspeed
```

3. Paste your API key when prompted

The template writes the base URL, V2.6 model slots (`mimo-v2.6-pro[1m]` or `mimo-v2.6-pro-ultraspeed[1m]` plus `mimo-v2.6-flash[1m]`), and `CLAUDE_CODE_MAX_OUTPUT_TOKENS=128000`.

## Ultraspeed templates

For latency-sensitive sessions, claude-multi provides `mimo-ultraspeed` (pay-per-token) and `mimo-token-ultraspeed` (Token Plan). Both map `mimo-v2.6-pro-ultraspeed[1m]` (up to 20x output speed) to primary, opus, sonnet, and fable while keeping `mimo-v2.6-flash[1m]` for haiku and subagents.

```sh
claude-multi add mimo-ultraspeed
claude-multi add mimo-token-ultraspeed
```

> **Cost and tier warning:** `mimo-v2.6-pro-ultraspeed[1m]` bills at **10x the per-token price or credit cost** of standard V2.6-Pro ($4.35/1M input and $8.70/1M output vs $0.435/$0.87). It is available on the **real-time API only** (no Batch API). On Token Plan, `mimo-token-ultraspeed` requires a **Pro or Max** tier — it is **not supported on Lite or Standard**.

## Pricing details

Xiaomi bills per token with no monthly minimum on the standard API. Cache hits are cheap enough that long, repeated context barely moves the bill.

| Model                    | Input / 1M | Output / 1M | Cache hit / 1M |
| ------------------------ | ---------- | ----------- | -------------- |
| MiMo-V2.6-Pro            | $0.435     | $0.87       | $0.0036        |
| MiMo-V2.6-Pro-Ultraspeed | $4.35      | $8.70       | 10x standard   |
| MiMo-V2.6-Flash          | $0.14      | $0.28       | $0.0028        |

A Pro cache hit costs about 0.8% of the input rate. A Flash hit costs about 2%. The pricing pages list no separate cache-write fee, so the first pass bills at the input rate and reuse bills at the hit rate.

MiMo-V2.6-Pro-Ultraspeed costs **10x** standard V2.6-Pro ($4.35/1M input and $8.70/1M output vs $0.435/$0.87) and is real-time API only (no Batch API). Both Ultraspeed templates keep haiku and subagents on `mimo-v2.6-flash[1m]` so background work stays on the Flash tier.

At standard rates, V2.6 Flash is one of the cheapest 1M-context models in claude-multi. It undercuts DeepSeek Flash on output at any hour, and its input rate is slightly lower even off-peak. Standard Pro costs about 3.1x Flash on input and output.

Rates come from Xiaomi's model pages for [V2.6-Pro](https://mimo.mi.com/models/en-US/mimo-v2.6-pro) and [V2.6-Flash](https://mimo.mi.com/models/en-US/mimo-v2.6-flash).

## Token Plan

Xiaomi also sells a [Token Plan subscription](https://mimo.mi.com/docs/en-US/tokenplan/Token%20Plan/subscription) with a monthly credit pool. Use `mimo-token` for standard speed or `mimo-token-ultraspeed` for Ultraspeed:

```sh
claude-multi add mimo-token
# Or for Pro/Max plans that include Ultraspeed (10x credit cost):
claude-multi add mimo-token-ultraspeed
```

Token Plan runs on regional endpoints. Both Token Plan templates default to China. After setup, replace `ANTHROPIC_BASE_URL` with the endpoint shown in your subscription console (or pass `--region`):

| Region    | Base URL                                          |
| --------- | ------------------------------------------------- |
| China     | `https://token-plan-cn.xiaomimimo.com/anthropic`  |
| Singapore | `https://token-plan-sgp.xiaomimimo.com/anthropic` |
| Europe    | `https://token-plan-ams.xiaomimimo.com/anthropic` |

The Token Plan key is separate from a pay-as-you-go key. Individual plans start at $6/month for Lite, which covers `mimo-v2.6-pro` and `mimo-v2.6-flash`. **Ultraspeed (`mimo-v2.6-pro-ultraspeed`) requires a Pro or Max tier (not Lite or Standard) and consumes 10x credits per token.** The plan is limited to coding tools, not automated scripts or application backends, so check the terms before pointing a production service at it.

## Where it fits

MiMo is the low-cost multimodal option. If your agent needs to read screenshots, watch a screen recording, or take audio input, V2.6 Pro handles it in the same 1M window as the text context. Flash does the same for less when the task is routine.

The 128K output ceiling matches what Claude Code allows for an unrecognized model ID. DeepSeek and MiniMax list larger model maximums, but the client caps output at 128,000 either way, so the practical ceiling is the same.

Use standard `mimo` or `mimo-token` for everyday work, and reserve `mimo-ultraspeed` or `mimo-token-ultraspeed` for interactive sessions where up to 20x output speed justifies 10x token/credit cost (and a Pro or Max plan on Token Plan). Standard API fits bursty usage; Token Plan fits predictable monthly usage.

## Related providers

- [DeepSeek](/providers/deepseek/) - also pay-per-token, 1M context, 384K output
- [Kimi](/providers/kimi/) - 1M context on K3.1 Pro, built for tool use
- [MiniMax](/providers/minimax/) - same 1M context, M4 at $0.80/$3.10
