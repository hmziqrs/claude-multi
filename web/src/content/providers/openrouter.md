---
title: "OpenRouter Provider for Claude Code"
description: "Run Claude Code with the latest Claude models through OpenRouter. Pay per token with one key and no Anthropic account."
provider: "openrouter"
tagline: "The latest Claude models, pay per token"
setupCommand: "claude-multi add openrouter"
useCases:
  - "Claude without an Anthropic subscription"
  - "One bill across several models"
  - "Short bursts of heavy work"
pricing: "Pay-per-token via OpenRouter"
order: 10
updated: 2026-12-11
---

The `openrouter` template runs Claude models through [OpenRouter](https://openrouter.ai/docs/cookbook/coding-agents/claude-code-integration). It uses OpenRouter's `latest` aliases, so you move to new Claude releases without updating the template.

## Model specs

| Role                     | Model                                 | Context |
| ------------------------ | ------------------------------------- | ------- |
| Primary, opus, subagents | `~anthropic/claude-opus-latest[1m]`   | 1M      |
| Sonnet                   | `~anthropic/claude-sonnet-latest[1m]` | 1M      |
| Fable                    | `~anthropic/claude-fable-latest[1m]`  | 1M      |
| Haiku                    | `~anthropic/claude-haiku-latest`      | 1M      |

> **Use Claude models:** OpenRouter says Claude Code is "only guaranteed to work with the Anthropic first-party provider." Other models may break tool calls.

## Setup

1. Create an account at [openrouter.ai](https://openrouter.ai), add credits, and create an API key, which starts with `sk-or-v1-`
2. Run the setup command and pick this template:

```sh
claude-multi add openrouter
```

3. Paste your API key when prompted

The template sets `ANTHROPIC_API_KEY` to an empty value on purpose. If a real Anthropic key is set there, requests can go to Anthropic instead.

## Pricing details

OpenRouter passes through each model's list price and adds a 5.5% fee when you buy credits by card. Credits expire after 365 days. Subagents use Opus here, as in OpenRouter's guide. To spend less, run `/model sonnet`.

## Related providers

- [OpenCode Go](/providers/opencode-go/) - several models by subscription
- [Ollama Cloud](/providers/ollama-cloud/) - open models, pay-per-token
- [DeepSeek](/providers/deepseek/) - low per-token cost
