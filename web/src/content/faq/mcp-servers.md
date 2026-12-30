---
question: "How do I manage MCP servers across instances?"
description: "claude-multi can list, copy, and verify MCP server configs across all your instances from the TUI or CLI."
category: "Plugins & MCP"
order: 7
---

MCP servers let Claude Code talk to external tools such as Jira, GitHub, Slack, and databases. Each instance can have its own set. claude-multi has three commands for them:

- `claude-multi mcp list`: show MCP server configs across all instances
- `claude-multi mcp copy <source> <target>`: add the source's MCP servers to the target, which keeps its own when both use a name
- `claude-multi mcp verify`: check that each server config has a command (stdio) or a URL (HTTP and SSE)

With no arguments, `mcp copy` asks for the source and target instances.

When you create an instance through the TUI, the Copy Options step can bring MCP configs over from your default Claude Code install. The CLI equivalent is `--copy-mcp`.

MCP configs live in the `mcpServers` block of `~/.claude-<name>/.claude.json`, where Claude Code keeps user-scope servers. claude-multi 0.16.0 and older wrote them to `settings.json` or `mcp.json`, which Claude Code does not read.

The [plugins and MCP guide](/docs/plugins-mcp/) covers setup details and edge cases. The implementation is in [src/config/](https://github.com/hmziqrs/claude-multi/tree/master/src/config).
