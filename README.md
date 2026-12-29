<div align="center">

<img src="https://raw.githubusercontent.com/hmziqrs/claude-multi/master/public/favicon-animated.svg" width="256" height="256" alt="claude-multi logo">

<h1 align="center">claude-multi</h1>

<p align="center">
  Run multiple isolated Claude Code instances side by side. Each one gets its own provider, config directory, plugins, MCP servers, and <code>claude-&lt;name&gt;</code> command.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/claude-multi"><img src="https://img.shields.io/npm/v/claude-multi?style=flat-square" alt="npm version" /></a>
  <a href="https://github.com/hmziqrs/claude-multi/blob/master/LICENSE"><img src="https://img.shields.io/github/license/hmziqrs/claude-multi?style=flat-square" alt="license" /></a>
  <a href="https://github.com/hmziqrs/claude-multi"><img src="https://img.shields.io/github/stars/hmziqrs/claude-multi?style=flat-square" alt="GitHub stars" /></a>
</p>

---

</div>

## Demo

https://github.com/user-attachments/assets/790edd9c-6ee2-425a-952c-397ad047d653

---

## Why claude-multi

Claude Code is great. Switching between providers and model setups is not.

If you want to try GLM today and DeepSeek tomorrow, you usually end up editing `settings.json` by hand, juggling env vars, swapping keys, or maintaining a bunch of shell aliases.

The other option is each provider's own CLI tool. Every tool has its own workflow, its own flags, its own way of doing things. Learning a new harness for every model gets old fast.

So I went the other way: keep one harness I already like, and put the providers behind it. It's still Claude Code under the hood, so `/loop`, `/goal`, skills, MCP servers, and plugins all keep working.

```bash
claude
claude-glm
claude-deepseek
claude-minimax
```

---

## Install

Requires Node.js 22+ or Bun 1+, and [Claude Code](https://code.claude.com/docs/en/setup) installed (`claude` on your `PATH`).

claude-multi installs globally with bun, npm, or pnpm.

```bash
bun add -g claude-multi
# or: npm install -g claude-multi
# or: pnpm add -g claude-multi
```

---

## Quick start

```bash
claude-multi
```

That's the only command to remember. Everything else happens in the terminal UI: pick Add new instance, and the wizard walks you through a name, a provider template, and an API key. When it finishes you have a `claude-<name>` command running real Claude Code against an isolated `~/.claude-<name>/` config.

Two things worth knowing:

- If the menu shows a `!` health hint, press `!` to see what's wrong and fix it.
- After upgrading claude-multi, run `claude-multi doctor check` to see pending provider template updates, then `claude-multi doctor fix` to apply them. `doctor fix` backs up `settings.json` first and keeps any values you changed yourself.

Full documentation: **https://claude-multi.hmziq.xyz**

---

## Providers

| Provider                            | Endpoint                                      | Template name           |
| ----------------------------------- | --------------------------------------------- | ----------------------- |
| GLM Coding Plan                     | `api.z.ai`                                    | `glm`                   |
| MiniMax                             | `api.minimax.io`                              | `minimax`               |
| MiniMax (Highspeed)                 | `api.minimax.io`                              | `minimax-highspeed`     |
| DeepSeek                            | `api.deepseek.com`                            | `deepseek`              |
| Xiaomi MiMo                         | `api.xiaomimimo.com`                          | `mimo`                  |
| Xiaomi MiMo (Ultraspeed)            | `api.xiaomimimo.com`                          | `mimo-ultraspeed`       |
| Xiaomi MiMo (Token Plan)            | `token-plan-cn.xiaomimimo.com`                | `mimo-token`            |
| Xiaomi MiMo (Token Plan Ultraspeed) | `token-plan-cn.xiaomimimo.com`                | `mimo-token-ultraspeed` |
| Moonshot Kimi                       | `api.moonshot.ai`                             | `kimi`                  |
| Moonshot Kimi (Highspeed)           | `api.moonshot.ai`                             | `kimi-highspeed`        |
| Alibaba Qwen                        | `dashscope-intl.aliyuncs.com`                 | `qwen`                  |
| Alibaba Qwen Coding Plan            | `coding-intl.dashscope.aliyuncs.com`          | `qwen-coding`           |
| Qwen Token Plan (Alibaba)           | `token-plan.ap-southeast-1.maas.aliyuncs.com` | `qwen-token`            |
| Kimi Code (membership)              | `api.kimi.ai`                                 | `kimi-code`             |
| StepFun Step Plan                   | `api.stepfun.ai`                              | `stepfun`               |
| BytePlus ModelArk Agent Plan        | `ark.ap-southeast.bytepluses.com`             | `byteplus`              |
| OpenCode Go                         | `opencode.ai`                                 | `opencode-go`           |
| OpenRouter                          | `openrouter.ai`                               | `openrouter`            |
| Ollama Cloud                        | `ollama.com`                                  | `ollama-cloud`          |
| Meituan LongCat                     | `api.longcat.chat`                            | `longcat`               |

Templates write `ANTHROPIC_BASE_URL`, `ANTHROPIC_MODEL`, and related env vars into `~/.claude-<name>/settings.json`. Every template except `openrouter` maps `ANTHROPIC_DEFAULT_FABLE_MODEL` to its primary model, and the templates that set an effort level also set `CLAUDE_CODE_ALWAYS_ENABLE_EFFORT=1`. Provider sync keeps values you changed yourself and restores model slots to the current template.

---

## How it works

Each instance is a config dir at `~/.claude-<name>/` plus a wrapper script at `~/.local/bin/claude-<name>` that sets `CLAUDE_CONFIG_DIR` and runs the unmodified `claude` binary. No fork, no patch. The instance registry lives in `~/.claude-multi/config.json`.

```sh
#!/bin/sh
export CLAUDE_CONFIG_DIR="/Users/you/.claude-glm"
exec "/Users/you/.local/bin/claude" "$@"
```

Auto-sync symlinks `plugins/` and `skills/` back to `~/.claude/`, so a plugin you install once shows up in every instance that opted in. Skip it (or toggle it later in the menu) if you want an instance fully independent.

---

## Troubleshooting

**`claude-<name>` command not found.** Your `~/.local/bin` probably isn't on `PATH`:

```bash
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc && source ~/.zshrc
```

**Broken plugin or skill symlinks.** Pick Re-sync symlinks in the TUI.

**The Ink TUI renders wrong.** `CLAUDE_MULTI_INK=false claude-multi` gets you the plain prompts UI with the same flows.

---

## License

MIT. See [LICENSE](./LICENSE). Copyright (c) 2026 hmziqrs.
