# Contributing

You need [Bun](https://bun.sh/) 1.5+, Git and [Claude Code](https://code.claude.com/docs/en/setup) with `claude` on your `PATH`.

```bash
git clone https://github.com/hmziqrs/claude-multi.git
cd claude-multi
bun install
```

## Layout

| Path             | What it holds                                                                  |
| ---------------- | ------------------------------------------------------------------------------ |
| `src/commands/`  | One file per CLI command                                                       |
| `src/ink/`       | The terminal UI                                                                |
| `src/config/`    | Instances, settings, plugin and MCP copying                                    |
| `src/templates/` | Provider templates, read by the CLI and the site                               |
| `bin/`           | The `sh` shim npm installs. It runs the bundle on Bun, or on Node without Bun. |
| `test/`          | CLI tests                                                                      |
| `web/`           | The Astro site at [claude-multi.hmziq.xyz](https://claude-multi.hmziq.xyz)     |
| `audio/`         | Audio versions of blog posts                                                   |

## Commands

| Command             | What it does                                             |
| ------------------- | -------------------------------------------------------- |
| `bun run dev`       | Run the CLI from source                                  |
| `bun run dev:web`   | Run the site on port 4420                                |
| `bun run test`      | Run all tests                                            |
| `bun run lint`      | Lint with the limits in `bunfig.toml`                    |
| `bun run fmt`       | Format                                                   |
| `bun run typecheck` | Type-check the CLI and the site                          |
| `bun run build`     | Bundle the CLI to `build/`                               |
| `bun run build:web` | Build the site to `web/dist`                             |
| `bun run check`     | Run the format, lint, type, test, build and brand checks |

Tests work in temporary directories, so they do not touch your own instances.

## Rules the code follows

- Config files are written to a temporary file, checked and then renamed. See `src/util/json-file.ts`.
- Copying settings from `~/.claude` uses an allowlist. The `env` block, which holds API keys, is never copied.
- Errors are `ClaudeMultiError` with an `ErrorCode`.
- The CLI must run on Node 22+ and Bun, on macOS, Linux and Windows.

## Add a provider template

1. Add the template in `src/templates/`. Set `ANTHROPIC_DEFAULT_FABLE_MODEL` to its primary model, unless the provider serves Claude Fable. If it sets `CLAUDE_CODE_EFFORT_LEVEL`, also set `CLAUDE_CODE_ALWAYS_ENABLE_EFFORT=1`.
2. Add its page in `web/src/content/providers/` and its row in `README.md`.
3. Update `web/src/content/docs/docs/environment-variables.md` and `.github/workflows/model-review.yml`.
4. Run `bun run check`.

## Pull requests

Branch from `master`, add your change under `## [Unreleased]` in `CHANGELOG.md`, run `bun run check` and open the pull request against `master`. Leave the `version` in `package.json` alone: a new version publishes to npm.
