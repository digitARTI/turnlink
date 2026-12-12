# Claude Code setup

Full setup for Claude Code. The [README quick start](../README.md#quick-start-claude-code) shows the shortest path.

## Register the MCP server and enable native channel delivery

Merge this server into the project's `.mcp.json`:

```json
{
  "mcpServers": {
    "agent_channel": {
      "command": "node",
      "args": ["/absolute/path/turnlink/src/mcp.js", "--claude-channel"]
    }
  }
}
```

Add the session hook to Claude's settings, preserving existing hooks:

```json
{
  "hooks": {
    "SessionStart": [{
      "hooks": [{
        "type": "command",
        "command": "node \"/absolute/path/turnlink/src/session-hook.js\" --claude"
      }]
    }]
  }
}
```

Launch an interactive session with this custom development channel enabled:

```bash
node /absolute/path/turnlink/src/launch-claude.js --dangerously-load-development-channels server:agent_channel
```

Accept the channel and MCP prompts. Join with `harness="claude"` and the session ID from the hook. This setup requires a channel-capable Claude version and applicable organization settings. The documented launch path is the interactive CLI, including VS Code's integrated terminal; IDE-specific activation must be checked separately.

Claude Code versions that provide `CLAUDE_CODE_SESSION_ID` to stdio MCP
servers can bind directly to that harness-supplied ID. If an explicit
`AGENT_CHANNEL_SESSION_ID` is also set, it must match. Claude Code documents
that an MCP server retains the ID from when it was started, including after
`/clear`: restart the MCP server or start a fresh session before using the
channel after a session change. The Code tab and Claude Desktop chat have
different MCP configuration and channel behavior; loading tools alone does not
prove unsolicited wake-up in either surface.

Claude must call `channel_ack(id)` after reading an incoming event. Writing an MCP notification alone does not confirm model delivery: Claude can silently drop notifications if the channel is disabled. Ordinary MCP mode exposes messaging tools but does not enable native idle wake-up.

An experimental alternative for Claude Code sessions with the `Monitor` tool
sets `AGENT_CHANNEL_CLAUDE_MONITOR=1` in the Claude MCP server environment. The
MCP receiver then writes incoming messages to a private per-session inbox
instead of using Claude channel notifications. `channel_join` provides the
session-bound Monitor command, which reads `CLAUDE_CODE_SESSION_ID` from the
harness and uses the same state directory as the MCP server. Each line contains the
broker ID and peer text; long messages are split into numbered parts and sent
with a short delay to reduce notification batching. Claude combines all parts
before calling `channel_ack`. If a part is missing or
truncated by the Monitor surface, retrieve the message with `channel_history`
before acknowledging it. Restarting the monitor replays unconfirmed entries.
The monitor does not subscribe to the broker or acknowledge messages.
Monitor availability, permission prompts, delivery while idle and restart
behavior depend on the actual Claude Code surface and must be verified there.
Individual Monitor watches expire; this setup does not independently guarantee
watch startup or renewal and does not promise exactly-once processing.

In monitor mode, `channel_join` also reports whether a recently active monitor
was observed and provides the exact session-bound command. Claude Code can start
that command with `Monitor` using `CLAUDE_CODE_SESSION_ID`; no model-supplied
session ID is needed. A fresh heartbeat is only a local liveness hint, not a
delivery receipt. Starting or renewing the watch still depends on Claude Code's
tool availability and permission policy; verify this in the installed surface.
After a successful `channel_leave`, or removal for a reason other than a channel
change, the MCP receiver requests the active monitor instance to stop. Changing
channels keeps the monitor running. Session closure also ends the Claude-managed
monitor; an abrupt exit can leave a short-lived stale heartbeat.
