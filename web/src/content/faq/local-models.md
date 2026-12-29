---
question: "Can I use it with local models like Ollama?"
description: "Any provider that exposes an Anthropic-compatible REST API works, including Ollama, LM Studio, vLLM, and local proxies."
category: "Providers"
order: 16
---

Yes, if your local model server exposes an Anthropic-compatible endpoint. Claude Code speaks the Anthropic API protocol.

#### How to set it up

Create an instance without a template:

```sh
claude-multi add local --skip-prompts
```

Then create or edit `~/.claude-local/settings.json` and add the env vars:

```json
{
  "env": {
    "ANTHROPIC_BASE_URL": "http://localhost:11434",
    "ANTHROPIC_AUTH_TOKEN": "ollama",
    "ANTHROPIC_API_KEY": "",
    "ANTHROPIC_MODEL": "your-model-name",
    "ANTHROPIC_DEFAULT_FABLE_MODEL": "your-model-name",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "your-fast-model"
  }
}
```

Replace the URL, token, and model names with what your server exposes:

| Server    | Base URL                 | Token      |
| --------- | ------------------------ | ---------- |
| Ollama    | `http://localhost:11434` | `ollama`   |
| LM Studio | `http://localhost:1234`  | `lmstudio` |
| vLLM      | `http://localhost:8000`  | `dummy`    |

For LM Studio, also set `CLAUDE_CODE_ATTRIBUTION_HEADER` to `0`.

Use the base URL for its Anthropic API. Claude Code appends `/v1/messages` to it. If the server supports effort levels, also set `CLAUDE_CODE_EFFORT_LEVEL` and `CLAUDE_CODE_ALWAYS_ENABLE_EFFORT=1`. Provider templates show how base URLs and model mappings are set in [src/templates.ts](https://github.com/hmziqrs/claude-multi/blob/master/src/templates.ts).

#### What works

If your server implements the Anthropic messages API, Claude Code can use it. [Ollama](https://docs.ollama.com/api/anthropic-compatibility) supports a subset of that API from v0.14.0, so it can serve Claude Code directly. [LiteLLM](https://github.com/BerriAI/litellm) can proxy many backends behind an Anthropic-compatible API. [LM Studio](https://lmstudio.ai/docs/integrations/claude-code) and [vLLM](https://docs.vllm.ai/en/latest/serving/integrations/claude_code.html) also support Claude Code directly. For vLLM, turn on tool calling with `--enable-auto-tool-choice` and a `--tool-call-parser`. To run open models without your own hardware, use the [Ollama Cloud template](/providers/ollama-cloud/).

The further your setup drifts from the Anthropic API spec, the more edge cases you hit. Streaming and tool use usually break first.

#### Cost

Local models have no per-token API cost. You pay in compute: GPU time and electricity. If you already own the hardware, that can be cheaper for high-volume work such as code generation and refactoring.
