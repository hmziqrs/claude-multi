<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/hmziqrs/claude-multi/master/web/icons/favicon.svg" />
    <img src="https://raw.githubusercontent.com/hmziqrs/claude-multi/master/web/icons/favicon-light.svg" width="96" height="96" alt="claude-multi" />
  </picture>
</p>

<h1 align="center">claude-multi</h1>

<p align="center">
  <a href="https://github.com/hmziqrs/claude-multi/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/hmziqrs/claude-multi/ci.yml?branch=master&label=ci" alt="CI status" /></a>
  <a href="https://www.npmjs.com/package/claude-multi"><img src="https://img.shields.io/npm/v/claude-multi?label=npm&color=cb3837" alt="npm version" /></a>
  <a href="https://claude-multi.hmziq.xyz"><img src="https://img.shields.io/badge/website-claude--multi.hmziq.xyz-f38230" alt="Website: claude-multi.hmziq.xyz" /></a>
  <a href="https://github.com/hmziqrs/claude-multi/blob/master/LICENSE"><img src="https://img.shields.io/github/license/hmziqrs/claude-multi" alt="MIT license" /></a>
</p>

<p align="center">
  <a href="https://claude-multi.hmziq.xyz/docs/"><b>Docs</b></a> ·
  <a href="https://claude-multi.hmziq.xyz/providers/"><b>Providers</b></a> ·
  <a href="https://claude-multi.hmziq.xyz/faq/"><b>FAQ</b></a> ·
  <a href="https://github.com/hmziqrs/claude-multi/blob/master/CHANGELOG.md"><b>Changelog</b></a>
</p>

Run isolated Claude Code instances side by side. Each one has its own provider, config directory, plugins, MCP servers and `claude-<name>` command. claude-multi is free and runs on macOS, Linux and Windows. You bring the API key or plan for each provider.

https://github.com/user-attachments/assets/790edd9c-6ee2-425a-952c-397ad047d653

I wanted to use GLM one day and DeepSeek the next without editing `settings.json`, swapping keys or learning another CLI. claude-multi keeps Claude Code and puts the providers behind it, so `/loop`, `/goal`, skills, MCP servers and plugins keep working.

```bash
claude
claude-glm
claude-deepseek
claude-minimax
```

## Install

You need Node.js 22+ or Bun 1+, and [Claude Code](https://code.claude.com/docs/en/setup) with `claude` on your `PATH`.

```bash
bun add -g claude-multi
# or: npm install -g claude-multi
# or: pnpm add -g claude-multi
```

## Quick start

```bash
claude-multi
```

Pick **Add new instance**, then give it a name, a provider template and an API key. You get a `claude-<name>` command that runs Claude Code with its own config in `~/.claude-<name>/`.

- If the menu shows a `!` health hint, press `!` to see the problem and fix it.
- After you update claude-multi, run `claude-multi doctor check` to see provider template changes and `claude-multi doctor fix` to apply them. `doctor fix` backs up `settings.json` first and keeps your API key and custom tuning values.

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

Templates write `ANTHROPIC_BASE_URL`, `ANTHROPIC_MODEL` and related variables into `~/.claude-<name>/settings.json`. The [providers page](https://claude-multi.hmziq.xyz/providers/) lists the models, prices and plan limits.

## How it works

Each instance is a config directory at `~/.claude-<name>/` and a wrapper script at `~/.local/bin/claude-<name>`. The wrapper sets `CLAUDE_CONFIG_DIR` and runs the unmodified `claude` binary. The list of instances is in `~/.claude-multi/config.json`.

```sh
#!/bin/sh
export CLAUDE_CONFIG_DIR='/Users/you/.claude-glm'
exec '/Users/you/.local/bin/claude' "$@"
```

Auto-sync links `plugins/` and `skills/` back to `~/.claude/`, so a plugin you install once appears in every instance that has it turned on. Leave it off to keep an instance separate.

## Troubleshooting

**`claude-<name>` command not found.** `~/.local/bin` is probably not on your `PATH`:

```bash
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc && source ~/.zshrc
```

**Broken plugin or skill symlinks.** Pick **Re-sync symlinks** in the menu.

**The terminal UI renders wrong.** Use the subcommands instead. `claude-multi --help` lists them, and `claude-multi add <name> --provider <template> --api-key <key>` needs no terminal UI.

The [troubleshooting page](https://claude-multi.hmziq.xyz/docs/troubleshooting/) covers more.

## License

MIT. See [LICENSE](https://github.com/hmziqrs/claude-multi/blob/master/LICENSE).

<details>
<summary>Work on claude-multi</summary>

You need Bun 1.5.

```bash
git clone https://github.com/hmziqrs/claude-multi.git
cd claude-multi
bun install
bun run dev
bun run check
```

[CONTRIBUTING.md](https://github.com/hmziqrs/claude-multi/blob/master/CONTRIBUTING.md) covers the layout, the rules and how to add a provider template.

</details>
