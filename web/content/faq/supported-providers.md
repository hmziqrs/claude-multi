---
question: "Which AI providers are supported?"
description: "claude-multi ships 20 templates across 12 providers, including GLM, MiniMax, DeepSeek, Kimi, Qwen, and OpenRouter. Each template sets the endpoint and model mappings."
category: "Providers"
order: 3
---

A provider template bundles environment variables (base URL, model mappings, default settings) that claude-multi merges into a new instance. You bring the API key. There are 12 providers and 20 templates:

- GLM
- MiniMax, with standard and Highspeed variants
- DeepSeek
- Xiaomi MiMo, with pay-as-you-go, Token Plan, and Ultraspeed variants
- Kimi, with standard, Highspeed, and Kimi Code membership variants
- Qwen, with pay-as-you-go, Token Plan, and Coding Plan variants
- StepFun Step Plan
- BytePlus ModelArk Agent Plan
- OpenCode Go
- OpenRouter
- Ollama Cloud
- Meituan LongCat

The MiMo, MiniMax, Kimi, and Qwen entries include plan and speed variants, not separate providers. The `--provider` values are `glm`, `minimax`, `minimax-highspeed`, `deepseek`, `mimo`, `mimo-ultraspeed`, `mimo-token`, `mimo-token-ultraspeed`, `kimi`, `kimi-highspeed`, `qwen`, `qwen-coding`, `qwen-token`, `kimi-code`, `stepfun`, `byteplus`, `opencode-go`, `openrouter`, `ollama-cloud`, and `longcat`. The [providers page](/providers/) lists endpoints and model mappings for all 20.

#### Using Anthropic directly

You don't need a template for Anthropic. That is Claude Code's default. Run `claude` for Anthropic and use claude-multi for everything else. If you want an isolated config directory for Anthropic anyway:

```sh
claude-multi add anthropic --skip-prompts
```

It uses Claude Code's default Anthropic endpoint.

#### Using a provider that's not listed

Create an instance without a template and configure it yourself:

```sh
claude-multi add my-provider --skip-prompts
```

Then create or edit `~/.claude-my-provider/settings.json` and set `ANTHROPIC_BASE_URL`, `ANTHROPIC_MODEL`, `ANTHROPIC_DEFAULT_FABLE_MODEL`, and `ANTHROPIC_DEFAULT_HAIKU_MODEL`. If the provider supports effort levels, also set `CLAUDE_CODE_EFFORT_LEVEL` and `CLAUDE_CODE_ALWAYS_ENABLE_EFFORT=1`. The [configuration guide](/docs/configuration/) documents the settings format. Template definitions are in [src/templates.ts](https://github.com/hmziqrs/claude-multi/blob/master/src/templates.ts).
