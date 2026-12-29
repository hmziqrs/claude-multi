---
title: "Ollama Cloud Provider for Claude Code"
description: "Run Claude Code with GLM-5.4 and GLM-5.3-Flash on Ollama Cloud. Pay per token or use monthly credits, with no local GPU."
provider: "ollama-cloud"
tagline: "Open models in the cloud, no GPU needed"
setupCommand: "claude-multi add ollama-cloud"
useCases:
  - "Trying open models without local hardware"
  - "Privacy-sensitive work with no training on prompts"
  - "Small projects billed per token"
pricing: "Pay-per-token, or Pro at $20/month"
order: 11
updated: 2026-12-11
---

The `ollama-cloud` template connects Claude Code straight to [Ollama Cloud](https://docs.ollama.com/integrations/claude-code). You do not need Ollama installed. To use models on your own machine, see the [FAQ](/faq/).

## Model specs

| Role                         | Model           | Context |
| ---------------------------- | --------------- | ------- |
| Primary, opus, sonnet, fable | `glm-5.4`       | 1M      |
| Haiku, subagents             | `glm-5.3-flash` | 1M      |

The template sets `CLAUDE_CODE_MAX_CONTEXT_TOKENS` to 1000000 and `CLAUDE_CODE_MAX_OUTPUT_TOKENS` to 128000. Ollama does not publish output limits, so lower that value if long replies fail. Other models include `kimi-k3.1-pro` and `deepseek-v4.1-flash`. You can switch for a session with `/model`.

## Setup

1. Create an account at [ollama.com](https://ollama.com) and generate a key at [ollama.com/settings/keys](https://ollama.com/settings/keys)
2. Run the setup command and pick this template:

```sh
claude-multi add ollama-cloud
```

3. Paste your API key when prompted

## Pricing details

| Model         | Input / 1M | Output / 1M |
| ------------- | ---------- | ----------- |
| GLM-5.4       | $1.40      | $4.40       |
| GLM-5.3-Flash | $0.15      | $0.50       |

Pay-as-you-go has no monthly fee. Pro is $20/month with $60 of usage credits, and Max is $100/month with $300. Ollama does not support prompt caching, so long sessions resend their context at the full input rate.

## Related providers

- [GLM](/providers/glm/) - the same models on a Coding Plan
- [OpenRouter](/providers/openrouter/) - Claude models, pay-per-token
- [DeepSeek](/providers/deepseek/) - low per-token cost with caching
