---
title: "MiniMax M4 in Claude Code: 1M context, flat pricing"
description: "MiniMax M4 is now the minimax template default: 1M context, 262K max output, always-on thinking, flat $0.80/$3.10 pricing, and M3.1 Flash on background work."
date: 2026-12-04
updated: 2026-12-04
tags: [providers, models, minimax, benchmark, claude-code]
---

MiniMax released M4 on 2026-12-03. It is the main model in the claude-multi `minimax` template from version 0.15.0, in the primary, Opus, Sonnet, and Fable slots. Haiku and subagents stay on `MiniMax-M3.1-Flash[1m]`.

The template keeps the 524288 compaction window, effort `max`, `CLAUDE_CODE_ALWAYS_ENABLE_EFFORT=1`, and a 128000 output cap. Existing instances can sync with `claude-multi doctor fix`.

## What the template sets

The model and context settings in `~/.claude-<name>/settings.json`:

```json
{
  "env": {
    "ANTHROPIC_BASE_URL": "https://api.minimax.io/anthropic",
    "ANTHROPIC_MODEL": "MiniMax-M4[1m]",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "MiniMax-M4[1m]",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "MiniMax-M4[1m]",
    "ANTHROPIC_DEFAULT_FABLE_MODEL": "MiniMax-M4[1m]",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "MiniMax-M3.1-Flash[1m]",
    "CLAUDE_CODE_SUBAGENT_MODEL": "MiniMax-M3.1-Flash[1m]",
    "CLAUDE_CODE_AUTO_COMPACT_WINDOW": "524288",
    "CLAUDE_CODE_EFFORT_LEVEL": "max",
    "CLAUDE_CODE_ALWAYS_ENABLE_EFFORT": "1",
    "CLAUDE_CODE_MAX_OUTPUT_TOKENS": "128000"
  }
}
```

The shipped settings also set `API_TIMEOUT_MS` to 3000000 and disable nonessential traffic.

MiniMax's [Claude Code guide](https://platform.minimax.io/docs/m-plan/claude-code) maps M4 to every model slot it sets, including haiku. The claude-multi template keeps Flash in haiku and subagents because M4 costs 5.3x as much on input and 5.2x on output. Small subagent calls, such as file summaries and command output cleanup, do not need M4. If you want MiniMax's exact mapping, change the haiku and subagent IDs to `MiniMax-M4[1m]`.

Direct API calls use `MiniMax-M4`. MiniMax's Claude Code guide adds `[1m]` to declare the 1M window, and the template follows the guide.

## M4 specs

| Item               | MiniMax M4                                              |
| ------------------ | ------------------------------------------------------- |
| Context window     | 1,000,000 tokens                                        |
| Maximum output     | 262,144 tokens                                          |
| Recommended output | 131,072 tokens                                          |
| Thinking           | Always on                                               |
| Effort levels      | `low`, `medium`, `high`, `xhigh`, `max` (default `max`) |
| Input              | $0.80 per 1M tokens                                     |
| Output             | $3.10 per 1M tokens                                     |
| Cache read         | $0.05 per 1M tokens                                     |
| Input types        | Text, images, video                                     |
| Weights            | Announced, not released                                 |

Thinking cannot be disabled. Sending `thinking: {"type": "disabled"}` or `effort: "none"` returns a 400. The way to reduce thinking cost is to lower the effort level.

Thinking tokens count toward `max_tokens`, so the 128000 cap includes reasoning. M4 accepts up to 262,144 output tokens and recommends 131,072. Claude Code caps output at 128,000 for an unrecognized model ID, so the template sets 128000. The extra model headroom above 128K is not reachable through Claude Code.

Auto-compaction stays at 524288. MiniMax recommends a 512K window for coding tools even though the model supports 1M. M4 bills one flat rate at every input length.

## Pricing and plans

| Model                | Input per 1M | Output per 1M | Cache read per 1M |
| -------------------- | ------------ | ------------- | ----------------- |
| M4, flat             | $0.80        | $3.10         | $0.05             |
| M3.1 Flash, flat     | $0.15        | $0.60         | $0.015            |
| M3, up to 512K input | $0.30        | $1.20         | $0.06             |
| M3, above 512K input | $0.60        | $2.40         | $0.12             |

The rates are on [MiniMax's pricing page](https://platform.minimax.io/docs/pricing/overview). M4 has no long-context tier. MiniMax lists priority service at 1.5x for M3 only. M3.1 Flash does not support `service_tier`, and the M4 API reference does not document the field, so there is no priority toggle to set on either current model.

M Plan's Go, Explore, Build, and Scale tiers all include M4. On Go, Explore, and Build, M4 counts only toward the weekly limit. Scale has a weekly limit only. API keys and M Plan keys both use `api.minimax.io/anthropic`. The key type decides which quota is charged. MiniMax says M4 uses quota faster than the lighter models, and higher effort raises usage.

## What MiniMax reports for M4

MiniMax published the results below in its [launch post](https://www.minimax.io/blog/m4) and [technical report](https://github.com/MiniMax-AI/MiniMax-M4). M4 ran at max effort. Some rows are MiniMax's own runs, and rival numbers come from MiniMax, public leaderboards, or vendor disclosures. They come from more than one harness, so treat the table as a vendor comparison.

| Benchmark              | M4   | Kimi K3.1 Pro | DeepSeek V4.1 Flash | GLM-5.3 | Claude Opus 5.5 |
| ---------------------- | ---- | ------------- | ------------------- | ------- | --------------- |
| FrontierCode-AA 2.0    | 33.0 | 25.5          | 28.2                | 21.6    | **46.9**        |
| Terminal Bench 4.1     | 56.6 | **68.2**      | 32.3                | 40.9    | 59.1            |
| SWE-Marathon v1.2      | 44.0 | 39.2          | 29.2                | 32.9    | **72.5**        |
| Vibe Code Bench v1.1.1 | 76.4 | 71.5          | 74.6                | 66.3    | **78.5**        |
| OSWorld v2.1           | 80.0 | 79.6          | 69.3                | n/r     | **81.8**        |

n/r means MiniMax lists no result for that model.

M4 leads the three open-weight rivals on most of these rows. It beats Kimi K3.1 Pro on FrontierCode, SWE-Marathon, Vibe Code Bench, and OSWorld. Kimi keeps Terminal Bench 4.1 at 68.2 against 56.6, and MiniMax lists two more losses to Kimi in PMPP-Hard and GDPx. MiniMax says M4 has the best open-weight score on 27 of the 30 benchmarks in its table.

Claude Opus 5.5 stays ahead on every coding row shown here. The widest gap is SWE-Marathon, 72.5 against 44.0. Opus is also 1.8 points ahead on OSWorld, a computer-use test. M4 closes more of the gap on app building than on long autonomous engineering tasks.

Independent [Vals AI results](https://www.vals.ai/models/minimax_MiniMax-M4) put M4 at 61.65% on the Vals Index, 15th of 45 models, with 58.54% on SWE-bench Multimodal and 44.95% on Terminal-Bench 4.0. Those results are a check on the vendor table, but they do not make M4 a replacement for Claude on the hardest software tasks.

## How M4 gets its throughput

M4 is a 2.74 trillion parameter mixture-of-experts model with 66 billion active parameters per token. The architecture work targets memory pressure. MiniMax Sparse Attention 2 cuts per-token KV cache by 4x, and MFlashKV moves most of the KV cache to SSDs during decoding. MiniMax reports 100 tokens per second on Huawei's 950DT and 3x the throughput of Kimi K3.1 Pro on an Nvidia GB300 at the same output speed.

Those are vendor figures, and the weights are not out yet, so there is no independent serving test.

## Upgrade

New instance:

```bash
claude-multi add minimax
```

Existing instance:

```bash
claude-multi doctor check   # see what needs updating
claude-multi doctor fix     # re-applies the latest template
```

Or from the TUI: press `!` to open the health screen, then `f` to fix. The sync preserves your API key and any custom env vars. Model slots follow the template, so an existing M3.1 Flash instance moves to the M4 mapping after `doctor fix`.

For a cheaper main model, change the four main slots back to `MiniMax-M3.1-Flash[1m]` and keep the 524288 window. To use M3, change them to `MiniMax-M3[1m]`. M3 does not support tuning thinking depth.

The template sets `CLAUDE_CODE_EFFORT_LEVEL=max`, so `/effort` inside a session has no effect until you remove that variable. Some Claude Code versions also send `xhigh` as `high`, so use `max` if you need the deepest setting.

---

Provider reference with model mappings, endpoints, and plan notes: [/providers/](/providers/). Environment variable reference: [/docs/environment-variables/](/docs/environment-variables/). Template source: [src/templates.ts](https://github.com/hmziqrs/claude-multi/blob/master/src/templates.ts). For the previous MiniMax template, see the [M3.1 Flash post](/blog/minimax-m3-one-million-context-frontier-coding/). The [changelog](/changelog/) has the release history.
