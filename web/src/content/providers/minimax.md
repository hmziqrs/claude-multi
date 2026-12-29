---
title: "MiniMax M4 Provider for Claude Code"
description: "Run Claude Code with MiniMax-M4 or the 2-3x faster MiniMax-M4-Highspeed template, with M3.1-Flash in haiku and subagents. 1M context, always-on thinking, and flat per-token pricing."
provider: "minimax"
tagline: "M4 for main work, M3.1 Flash for background tasks"
setupCommand: "claude-multi add minimax"
useCases:
  - "Holding a large codebase in a single context"
  - "Full repository refactoring and migration"
  - "Long-running agentic tasks with extended tool chains"
  - "Multimodal coding with image and video understanding"
pricing: "Pay-per-token via minimax.io"
order: 2
updated: 2026-12-18
---

MiniMax-M4 is MiniMax's current model for Claude Code, [released December 3, 2026](https://www.minimax.io/blog/m4). It is a 2.74T-parameter mixture-of-experts model with 66B active parameters, a 1M token context window, and a 262,144 token output ceiling. Thinking is always on. M3.1 Flash remains the fast model, and M3 is the previous generation. MiniMax says open weights are coming, but has not released them. claude-multi ships two MiniMax templates: standard `minimax` for everyday cost and `minimax-highspeed` for 2 to 3x faster main-slot output at double the input and output price.

## Model specs

| Role                                              | Model                      | Context | Max output                   |
| ------------------------------------------------- | -------------------------- | ------- | ---------------------------- |
| Primary, opus, sonnet, fable                      | `MiniMax-M4[1m]`           | 1M      | 262,144, 131,072 recommended |
| Haiku, subagents                                  | `MiniMax-M3.1-Flash[1m]`   | 1M      | 512K, 128K recommended       |
| `minimax-highspeed`: primary, opus, sonnet, fable | `MiniMax-M4-Highspeed[1m]` | 1M      | 262,144, 131,072 recommended |
| Previous generation                               | `MiniMax-M3`               | 1M      | 512K                         |

M4 and M3.1 Flash both take text, images, and video as input. Thinking cannot be disabled on either model. The effort setting accepts `low`, `medium`, `high`, `xhigh`, and `max`, and defaults to `max`. M3 also takes text, images, and video, but thinking is off when the `thinking` field is omitted. Send `adaptive` to enable it.

M4-Highspeed runs the same model with the same 1M context and 262K output ceiling, at 2 to 3x the output speed and double the price. It is listed on the [Anthropic API reference](https://platform.minimax.io/docs/api-reference/text-anthropic-api) as pay-as-you-go only: M Plan subscriptions cannot use it.

The direct API ID is `MiniMax-M4`. MiniMax's Claude Code guide uses `MiniMax-M4[1m]`, and the `[1m]` suffix is a Claude Code context hint rather than part of the ID sent to MiniMax. Without it, Claude Code assumes a 200K window for an unrecognized model and compacts early.

M3.1 Flash has the same 1M context window and a 512K output ceiling. It costs $0.15 input and $0.60 output per 1M tokens, against $0.80 and $3.10 for M4.

## Template status

The standard `minimax` template pins `MiniMax-M4[1m]` in primary, opus, sonnet, and fable, and `MiniMax-M3.1-Flash[1m]` in haiku and subagents. The `minimax-highspeed` template swaps the four main slots to `MiniMax-M4-Highspeed[1m]` and keeps haiku and subagents on `MiniMax-M3.1-Flash[1m]` so background calls do not pay the 2x premium. Both set `CLAUDE_CODE_AUTO_COMPACT_WINDOW` to 524288, `CLAUDE_CODE_EFFORT_LEVEL` to `max`, `CLAUDE_CODE_ALWAYS_ENABLE_EFFORT` to `1`, `CLAUDE_CODE_MAX_OUTPUT_TOKENS` to 128000, `API_TIMEOUT_MS` to 3000000, and disable nonessential traffic. No manual edit is needed.

The split puts M4 on the main conversation and M3.1 Flash on background work. Background calls are frequent and usually short. M4 costs 5.3x as much on input and 5.2x on output, so the template leaves them on Flash.

MiniMax's [Claude Code guide](https://platform.minimax.io/docs/m-plan/claude-code) maps `MiniMax-M4[1m]` to every model slot it sets, including haiku, with the same 524288 compaction window and effort `max`. To match that setup, change the haiku and subagent model IDs in `~/.claude-<name>/settings.json` to `MiniMax-M4[1m]`.

To use M3.1 Flash in every slot, change the primary, opus, sonnet, and fable IDs to `MiniMax-M3.1-Flash[1m]`. M3 remains available as `MiniMax-M3[1m]` for the older model.

## Setup

1. Create an account at [minimax.io](https://minimax.io) and generate an API key
2. Run the setup command for standard speed (or `minimax-highspeed` for 2-3x faster main slots):

```sh
claude-multi add minimax
```

```sh
claude-multi add minimax-highspeed
```

3. Paste your API key when prompted

The template writes the base URL, model mapping, effort level, and output limit.

> **Cost warning (`minimax-highspeed`):** `MiniMax-M4-Highspeed[1m]` bills at **2x the input and output cost** of standard M4 ($1.60/1M input and $6.20/1M output vs $0.80/$3.10; cache reads $0.10 vs $0.05), and it is **pay-as-you-go only** — M Plan subscription quota cannot be spent on it. The template keeps haiku and subagents on standard `MiniMax-M3.1-Flash[1m]` so background calls do not pay the 2x rate.

## Pricing details

MiniMax bills per token through [minimax.io](https://minimax.io) with no monthly commitment. The [MiniMax pricing page](https://platform.minimax.io/docs/pricing/overview) lists the current rates:

| Model                   | Input / 1M | Output / 1M | Cache read / 1M |
| ----------------------- | ---------- | ----------- | --------------- |
| M4, flat rate           | $0.80      | $3.10       | $0.05           |
| M4-Highspeed, flat rate | $1.60      | $6.20       | $0.10           |
| M3.1 Flash, flat rate   | $0.15      | $0.60       | $0.015          |
| M3, up to 512K input    | $0.30      | $1.20       | $0.06           |
| M3, above 512K input    | $0.60      | $2.40       | $0.12           |

M4 and M3.1 Flash use one flat rate at every input length, including the full 1M context. M4-Highspeed is exactly double the M4 rate in every column. M3 keeps the older two-band price, with a higher rate above 512K input tokens. MiniMax lists the M3 figures as a permanent 50% discount from the earlier list prices.

Priority service is listed for M3 at 1.5x the standard rate. M3.1 Flash does not support `service_tier`, and M4's API reference does not document the field. There is no priority toggle to set on either current model.

M Plan subscriptions use the same `api.minimax.io` endpoint, and the key type decides which quota is consumed. The Go, Explore, Build, and Scale tiers all include M4. On Go, Explore, and Build, M4 counts only toward the weekly limit, and Scale has no 5-hour limit. The [M Plan page](https://www.minimax.io/m-plan) has the current tiers.

## What to watch

Thinking is always on for M4. You cannot disable it, and `CLAUDE_CODE_MAX_OUTPUT_TOKENS` covers thinking plus the visible answer. The 128000 cap in the template is a combined budget, so a long reasoning pass leaves less than 128K for the response.

The template sets effort to `max` through `CLAUDE_CODE_EFFORT_LEVEL`. While that variable is set, `/effort` inside a session has no effect. Remove the variable or change it in `~/.claude-<name>/settings.json` to use a lower level. Lower effort reduces thinking tokens and cost.

The 524288 compaction window follows MiniMax's recommendation for Claude Code, even though the model accepts 1M tokens. Claude Code uses that window for its compaction decision, so a session compacts against half the model's context limit. You can raise `CLAUDE_CODE_AUTO_COMPACT_WINDOW` up to 1000000, but MiniMax's guide keeps it at 524288.

M4's weights are promised, not released, so there is no local or self-hosted option yet.

## Where it fits

MiniMax fits when context length is the constraint and the main work needs more capacity than a Flash model. The 1M window means fewer compaction cycles on a large repository, and M4 is the stronger model in the main slots. Pick `minimax-highspeed` when waiting on long generations costs more than the 2x rate; otherwise stay on standard `minimax`.

M4 costs 5.3x the M3.1 Flash input rate and 5.2x the output rate. Keeping Flash in haiku and subagents holds down the cost of short background calls. If your sessions stay under 128K and the work is routine, M3.1 Flash in every slot is cheaper, and DeepSeek Flash matches it on off-peak price.

For benchmark comparisons against Opus 5.5, Kimi K3.1 Pro, DeepSeek V4.1 Flash, and GLM-5.3, see the [MiniMax M4 launch post](/blog/minimax-m4-claude-code-1m-context/).

## Related providers

- [DeepSeek](/providers/deepseek/) - 1M context, pay-per-token, off-peak discounts
- [GLM](/providers/glm/) - fixed monthly subscription plan
- [Kimi](/providers/kimi/) - 1M context on K3.1 Pro, built for tool-heavy work
