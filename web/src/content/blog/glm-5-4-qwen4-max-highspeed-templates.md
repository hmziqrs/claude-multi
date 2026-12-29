---
title: "GLM-5.4, Qwen4-Max, and highspeed provider templates in claude-multi"
description: "claude-multi now ships GLM-5.4 and Qwen4-Max in the default templates, plus three new highspeed and ultraspeed templates for Kimi and Xiaomi MiMo with built-in cost warnings."
date: 2026-12-02
updated: 2026-12-02
tags: [providers, models, glm, qwen, kimi, mimo, claude-code]
---

Two flagship models landed in late November 2026: Z.ai released GLM-5.4 on November 23, and Alibaba made Qwen4-Max generally available on November 16. Both work on the existing Anthropic-compatible endpoints, so claude-multi now maps them by default.

We also added three new templates for latency-sensitive runs: `kimi-highspeed`, `mimo-ultraspeed`, and `mimo-token-ultraspeed`. They are faster than the standard tiers, and they cost a lot more. Because of that, claude-multi now prints a cost or tier warning whenever you pick one of them in the CLI or interactive menu.

## GLM-5.4 on the Coding Plan

Z.ai's Coding Plan now lists three callable models: `glm-5.4`, `glm-5.3`, and `glm-5.3-flash`. There is no GLM-5.4-Flash yet, so the `glm` template keeps Flash in the haiku slot and moves everything else to `glm-5.4[1m]`.

| Role                         | Model               | Context |
| ---------------------------- | ------------------- | ------- |
| Primary, opus, sonnet, fable | `glm-5.4[1m]`       | 1M      |
| Haiku                        | `glm-5.3-flash[1m]` | 1M      |

Two other things changed in the `glm` template. First, `CLAUDE_CODE_EFFORT_LEVEL` moves from `high` to `max`, which matches Z.ai's current Claude Code guide for GLM-5.4. Second, the template now sets `CLAUDE_CODE_MAX_CONTEXT_TOKENS` to `1000000` alongside `CLAUDE_CODE_AUTO_COMPACT_WINDOW=1000000`.

GLM-5.4 also changes the credit math on the Coding Plan. Its multipliers are 4.6 input, 1.1 cached input, and 16 output, down from GLM-5.3's 6.9, 1.7, and 24. That gives you 1.5x the quota of GLM-5.3 on the same plan, and GLM-5.4 adds native vision input. If you already have a `glm` instance, `claude-multi doctor fix` moves your model slots to `glm-5.4[1m]` and updates the default `high` effort level to `max` while keeping any custom value you set yourself.

## Qwen4-Max on pay-per-token (and why Coding Plan stays put)

Alibaba released `qwen4-max` on November 16, 2026 with a 1M context window, 131K non-thinking max output, and 262K combined thinking and answer output. The pay-per-token `qwen` template now maps `qwen4-max` to primary, opus, and fable.

| Template      | Primary / Opus / Fable | Sonnet         | Haiku / Subagents |
| ------------- | ---------------------- | -------------- | ----------------- |
| `qwen`        | `qwen4-max`            | `qwen3.7-plus` | `qwen3.8-flash`   |
| `qwen-coding` | `qwen3.7-plus`         | `qwen3.7-plus` | `qwen3.7-plus`    |

`qwen4-plus` and `qwen4-flash` are not out yet, so sonnet stays on `qwen3.7-plus` and haiku and subagents stay on `qwen3.8-flash`.

The `qwen-coding` template does not change. Alibaba's DashScope Coding Plan only supports `qwen3.7-plus`, `qwen3.6-plus`, and `qwen3.5-plus` on the Qwen side. Neither `qwen4-max` nor the `qwen3.8-*` models work on that endpoint, so keeping `qwen3.7-plus` in every slot avoids broken configs.

## Highspeed and ultraspeed templates

Until now, if you wanted Moonshot's highspeed tier or Xiaomi's ultraspeed tier, you had to create a standard instance and edit `settings.json` by hand. That worked, but `claude-multi doctor fix` would treat the standard template as the source of truth if you ran a sync.

claude-multi now ships eleven templates total, including three dedicated speed variants:

| Template                | Primary / Opus / Fable / Sonnet | Haiku / Subagents     | Speed            | Cost note                            |
| ----------------------- | ------------------------------- | --------------------- | ---------------- | ------------------------------------ |
| `kimi-highspeed`        | `kimi-k3.1-pro-highspeed[1m]`   | `kimi-k3.1-pro[1m]`   | 2 to 3x faster   | 2x input/output ($4 / $20 per 1M)    |
| `mimo-ultraspeed`       | `mimo-v2.6-pro-ultraspeed[1m]`  | `mimo-v2.6-flash[1m]` | Up to 20x faster | 10x per-token ($4.35 / $8.70 per 1M) |
| `mimo-token-ultraspeed` | `mimo-v2.6-pro-ultraspeed[1m]`  | `mimo-v2.6-flash[1m]` | Up to 20x faster | 10x credits, Pro/Max tiers only      |

Notice that none of these put the expensive fast model in the haiku or subagent slots. Background tasks and subagent calls stay on standard `kimi-k3.1-pro[1m]` or `mimo-v2.6-flash[1m]` so you are not paying a 2x or 10x premium for file searches and summaries.

Provider detection also checks `ANTHROPIC_MODEL` now, not just `ANTHROPIC_BASE_URL`. Because `kimi` and `kimi-highspeed` share `https://api.moonshot.ai/anthropic` (and the MiMo standard and ultraspeed templates share their respective endpoints), `claude-multi doctor check` and `doctor fix` can tell them apart and will not silently downgrade a highspeed instance back to the standard model.

## Built-in cost and tier warnings

Fast tiers are easy to misclick and expensive to leave running by accident. Every highspeed template now carries a `warning` field that claude-multi displays when you add an instance, both in the non-interactive `claude-multi add --provider ...` flow and inside the interactive TUI before you enter your API key.

The numbers worth knowing before you switch:

- `kimi-highspeed` doubles the input and output rates compared to standard Kimi K3.1 Pro ($4.00/$20.00 per 1M tokens instead of $2.00/$10.00). Cache reads stay at $0.20 per 1M.
- `mimo-ultraspeed` multiplies the standard V2.6-Pro rate by ten ($4.35/$8.70 per 1M tokens instead of $0.435/$0.87). It works on the real-time API only and does not support the Batch API.
- `mimo-token-ultraspeed` burns 10x the credits of standard V2.6-Pro and requires a Token Plan Pro or Max subscription. Lite accounts cannot call it.

For most coding sessions, the standard templates are still the sensible default. Keep a separate highspeed instance around when you want fast interactive turnaround on a tight deadline, then switch back.

## Upgrading existing instances

If you already have a `glm` or `qwen` instance, check what will change first:

```sh
claude-multi doctor check
claude-multi doctor fix
```

To add one of the new speed templates:

```sh
claude-multi add kimi-highspeed
claude-multi add mimo-ultraspeed
claude-multi add mimo-token-ultraspeed
```

For `mimo-token-ultraspeed`, you can pass `--region cn`, `--region sgp`, or `--region ams` just like `mimo-token`.
