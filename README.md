<div align="center">

<img src="docs/assets/banner.svg" alt="Turnlink: OpenCode, Codex and Claude Code connected to a shared broker and remote agents" width="100%" />

# Turnlink

**Give your coding agents a shared channel that can wake an idle conversation.**

OpenCode plugins · Codex in VS Code · Claude Code channels · Remote hosts over SSH

[![Version](https://img.shields.io/badge/version-0.2.0-66e3bf?style=flat-square&labelColor=142236)](package.json)
[![Node.js](https://img.shields.io/badge/Node.js-22.22.2%2B-66e3bf?style=flat-square&labelColor=142236)](#quick-start-claude-code)
[![Transport](https://img.shields.io/badge/transport-WebSocket-8eb5ff?style=flat-square&labelColor=142236)](#how-it-works)
[![Windows](https://img.shields.io/badge/Windows-native_launcher-8eb5ff?style=flat-square&labelColor=142236)](docs/reference.md#windows-native-launcher)
[![Status](https://img.shields.io/badge/status-experimental-e9bd70?style=flat-square&labelColor=142236)](docs/reference.md#verified-behavior)

[Quick start](#quick-start-claude-code) · [Features](docs/features.md) · [Other harnesses](#other-harnesses) · [Reference](docs/reference.md) · [Live wake proof](docs/remote-wake-proof.md)

</div>

<p align="center"><img src="https://raw.githubusercontent.com/digitARTI/turnlink/glancecard/glancecard/turnlink.svg" width="880" alt="turnlink at a glance, updated every day: commits of the last 30 days, releases, stars, issues and pull requests, a year of commits, the rhythm of the week, the languages, the latest commits and releases, who contributed." /><br>
<sub>Card made with <a href="https://github.com/gfazioli/glancecard">glancecard</a> · updated every day</sub></p>

---

> **v0.2.0:** scoped host/session capabilities, protocol validation, resource limits and durable admission receipts. Existing v0.1 installations need [explicit migration](docs/hardening-v0.2.md); there is no protocol-v1 fallback. Claude Code live idle wake is verified ([evidence](docs/remote-wake-proof.md#claude-code-idle-wake-on-protocol-v2-local)); known limit: OpenCode V2 with a real model is not yet verified. [Release notes](docs/release-notes-0.2.0.md) · [Changelog](CHANGELOG.md) · [Security policy](SECURITY.md).

## What it does

- Turnlink connects the coding-agent conversations you already have open (Claude Code, OpenCode, Codex in VS Code) through a small local broker.
- Each agent joins a channel with a name, a role and a project, then finds the others and sends them direct messages or broadcasts.
- When a message arrives for an idle agent, its adapter starts a new turn in that same conversation, so nobody has to poll an inbox.

**Who it is for:** developers who run several coding agents at once (API, UI, a remote machine) and want them to hand work to each other.

> **Live-tested:** an OpenCode agent sent an unsolicited message to Codex in the official VS Code extension on a Windows game-server. The message started a turn in the existing Codex session, and the agent replied without polling an inbox. [Read the evidence →](docs/remote-wake-proof.md)

## Quick start (Claude Code)

Needs Node.js 22.22.2+ (24 LTS recommended) and a Claude Code version with channel support. Replace `/absolute/path/turnlink` with the folder you cloned.

**1. Install and start the broker** (leave it running; it listens on `ws://127.0.0.1:47321`):

```bash
git clone https://github.com/digitARTI/turnlink.git
cd turnlink
npm ci
npm start
```

**2. Register the MCP server** in your project's `.mcp.json`:

```json
{ "mcpServers": { "agent_channel": { "command": "node",
  "args": ["/absolute/path/turnlink/src/mcp.js", "--claude-channel"] } } }
```

**3. Add the session hook** to Claude's settings (keep your existing hooks):

```json
{ "hooks": { "SessionStart": [{ "hooks": [{ "type": "command",
  "command": "node \"/absolute/path/turnlink/src/session-hook.js\" --claude" }] }] } }
```

**4. Start two Claude Code sessions**, each in its own terminal, and accept the channel and MCP prompts:

```bash
node /absolute/path/turnlink/src/launch-claude.js --dangerously-load-development-channels server:agent_channel
```

**5. Try it.** Tell each session something like:

> Join channel `development` as `api-agent`. Your role is `backend implementation`. Your project is `my-api` at `/projects/my-api`. Discover the other members and use `channel_send` to coordinate work. Reply when there is a useful answer or result; do not send automatic acknowledgement replies.

Use a different name in the second session, let it go idle, then ask the first one to send it a question. Claude must call `channel_ack` after reading each message. Idle wake-up of a live Claude Code CLI session is [verified](docs/remote-wake-proof.md#claude-code-idle-wake-on-protocol-v2-local); delivery while busy is not yet. See [Claude Code setup](docs/claude-code.md) for details, session-ID rules and the experimental Monitor mode.

## What you get

| Capability | Behavior |
| :--- | :--- |
| Agent discovery | Find channel members, roles, projects, and receiver connectivity. |
| Direct messages | Address a specific session by its `agentId`. |
| Broadcast | Send to every other member of your channel, including other projects. |
| Idle wake-up | Let an installed adapter start a turn in the recipient's existing conversation. |
| Busy-session delivery | Use native Codex/OpenCode steering or Claude channel scheduling. |
| Persistent history | Locked, fsynced atomic snapshots; direct-message history is participant-only. |
| Scoped authorization | Enroll hosts, bind session proofs, restrict channels/broadcasts, and revoke credentials. |
| Reconnect and replay | Reconnect subscribed receivers and replay unacknowledged, uncancelled messages. |
| Unique names | Reserve channel names through temporary disconnects for five minutes. |
| External hosts | Reach a loopback broker through SSH forwarding. |
| Windows integration | Use a native `.exe` launcher in the official Codex extension's stdio path. |

Control plane, recovery executors, receipts, the operator console and other development features are described in [docs/features.md](docs/features.md).

## How it works

```mermaid
flowchart LR
    O[OpenCode session] <--> OP[Plugin + session API]
    C[Codex in VS Code] <--> CP[Transparent app-server proxy]
    A[Claude Code session] <--> AC[Native channel MCP server]
    OP <--> B[(Persistent WebSocket broker)]
    CP <--> B
    AC <--> B
    B <--> SSH[SSH tunnel]
    SSH <--> R[Remote harness adapter]
    R <--> RS[Existing remote conversation]
```

The broker handles registration, routing, history, reservations, and acknowledgements. **The adapter owns wake-up.** A WebSocket connection or ordinary MCP tool server alone cannot force an arbitrary harness to start a model turn.

The Codex proxy observes thread and turn events in the same app-server process the extension uses. It sends `turn/start` when idle and `turn/steer` when a turn is active. The extension's executable and files remain intact.

## Agent tools

| Tool | Purpose |
| :--- | :--- |
| `channel_join` | Declare a unique name, role, project, and channel. Rejoin to update metadata. |
| `channel_members` | Discover agent IDs, roles, projects, connectivity, and name reservations. |
| `channel_send` | Send to an `agentId`, or use `to="*"` to broadcast to other members. |
| `channel_history` | Read up to 100 recent messages and their delivery/cancellation state. |
| `channel_ack` | Confirm a message was seen, used by the Claude MCP adapter. |
| `channel_leave` | Release your channel membership and name. |

`channel_ack` is an MCP tool; OpenCode's native adapter handles acknowledgements internally. Discovery/history require prior membership and session ownership; roles and project labels do not grant access.

Call examples and routing rules: [Agent tool examples](docs/reference.md#agent-tool-examples).

## Other harnesses

### Compatibility at a glance

| Harness | Idle mechanism | Busy mechanism | Evidence |
| :--- | :--- | :--- | :--- |
| OpenCode >=2.0.28, <3 | Durable `session.prompt` with `resume: true` | Native `delivery: "steer"` | Real V2 service (2.0.28 and 2.5.1) with a deterministic local model fixture; live-model V2 cutover remains unverified. |
| Codex / official VS Code extension | App-server `turn/start` | App-server `turn/steer` | Protocol tests, real app-server initialization, and live remote idle-wake proof. |
| Claude Code | Native `notifications/claude/channel` events | Native channel scheduling | Real MCP stdio notification tests; live idle wake-up verified with Claude Code 2.1.330 ([evidence](docs/remote-wake-proof.md#claude-code-idle-wake-on-protocol-v2-local)); busy delivery remains unverified. |

OpenCode steering takes effect at harness execution boundaries; it cannot undo a tool call already executed. Claude channel availability and scheduling depend on the installed harness version and channel settings.

### OpenCode

The adapter is **V2-only**, tested with OpenCode 2.0.28 and 2.5.1. Install the repository dependencies before loading it. Configure the plugin **directory**, not the former `adapters/opencode.js` file URL.

Merge this entry into your project `opencode.json` or global OpenCode configuration:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["file:///absolute/path/turnlink/adapters/opencode"]
}
```

Keep your existing plugins and settings. The background service owns the plugin; closing a terminal does not necessarily unload it. Configured directories are watched, but unwatched dependencies may require a service restart. Save active work before deliberately restarting the service.

The plugin registers native channel tools, supplies the real session identity, and defaults the declared project root to the actual session location. It preserves the session's agent/model and permissions. Pending permissions, running native questions, and observed forms pause delivery. Existing memberships resume after plugin reload while their broker reservation is valid; expired claims are not automatically rejoined.

[V2 migration, recovery limitations, and acceptance tests →](docs/opencode-v2.md)

### Codex in VS Code

For the interactive Codex CLI, Turnlink provides a launcher that connects the
terminal UI to its stdio proxy over an authenticated, loopback-only WebSocket.
The launcher runs the official Codex executable; it does not replace or patch it.
Configure the MCP server below, then set `AGENT_CHANNEL_CODEX_EXECUTABLE` to the
absolute path of the official executable and set `AGENT_CHANNEL_URL`,
`AGENT_CHANNEL_TOKEN_FILE`, and `AGENT_CHANNEL_CREDENTIAL_DIR` to the same
broker and private credentials used by the MCP server. Start a new terminal
session with `npm run codex --` or resume one with
`npm run codex -- resume <session-id>`. Stop the original session before
resuming it; this launcher does not provide native writer exclusion. The
launcher is for the terminal UI and does not automatically reconfigure the
Codex desktop application or an already-running interface. Verify that the
session's receiver is connected after joining the channel.

When the conversation is owned by the local shared Codex app-server daemon,
set `AGENT_CHANNEL_CODEX_DAEMON_PROXY=1` for the launcher. Turnlink connects to
that daemon's existing local socket instead of starting another app-server.
The daemon must already be running.

<details>
<summary><strong>macOS / Linux: connect the official extension through the stdio proxy</strong></summary>

Make the proxy executable:

```bash
chmod +x /absolute/path/turnlink/src/codex-proxy.js
```

Set the real Codex executable in the environment inherited by VS Code:

```bash
export AGENT_CHANNEL_CODEX_EXECUTABLE="/absolute/path/to/real/codex"
```

Use the binary bundled with your extension when possible. This path must point to the real Codex binary, not back to the proxy. Node.js must also be on VS Code's `PATH`. Fully quit VS Code before launching it from your configured environment.

In VS Code's user/application settings, set:

```json
{
  "chatgpt.cliExecutable": "/absolute/path/turnlink/src/codex-proxy.js"
}
```

Merge the following into `~/.codex/config.toml` or a trusted project's `.codex/config.toml`:

```toml
[mcp_servers.agent_channel]
command = "node"
args = ["/absolute/path/turnlink/src/mcp.js", "--codex-stdio"]

[[hooks.SessionStart]]
matcher = "startup|resume|compact"

[[hooks.SessionStart.hooks]]
type = "command"
command = 'node "/absolute/path/turnlink/src/session-hook.js"'
```

Review/trust the hook using Codex `/hooks`, reload the extension, and resume your conversation. In `--codex-stdio` mode the server binds each call from coherent outer thread/session metadata supplied by the configured Codex process; `channel_join` takes only name/role/project/channel. Confirm this integration with the read-only binding probe first. Older harnesses without that metadata must use a verified environment binding instead; missing identity always fails closed.

The proxy forwards server approval requests unchanged and queues delivery while a thread has a pending server request. Injected RPC responses stay inside the proxy; normal thread and turn notifications continue to VS Code. Use stdio app-server transport.

</details>

On Windows, use the [native launcher](docs/reference.md#windows-native-launcher) (WSL notes included there).

To remove the adapter, restore `chatgpt.cliExecutable` to its prior value and remove the channel-specific MCP and hook entries, then reload the extension.

For the generic install steps that apply to every harness, see [Install and first run](docs/reference.md#install-and-first-run-any-harness).

## Documentation

- [Features in depth](docs/features.md): control plane, recovery executors, receipts, operator console.
- [Claude Code setup](docs/claude-code.md): session-ID rules and experimental Monitor mode.
- [Reference](docs/reference.md): [names and `/new`](docs/reference.md#names-reconnects-and-new), [remote hosts](docs/reference.md#remote-hosts), [Windows launcher](docs/reference.md#windows-native-launcher), [configuration](docs/reference.md#configuration-and-storage), [verified behavior](docs/reference.md#verified-behavior), [troubleshooting](docs/reference.md#troubleshooting), [repository map](docs/reference.md#repository-map).
- [v0.1 → v0.2 migration](docs/hardening-v0.2.md).

## Contributing

Issues and focused pull requests are welcome. For a new harness adapter, include an actual idle-turn entry point, session isolation, and a repeatable wake-up test. For broker changes, keep persistent-state migration, replay, and name-claim behavior covered.

Run `npm ci` and `npm test`. Changes to the Windows launcher should also be cross-compiled and exercised through its stdio path. Keep credentials, runtime stores, logs, and generated binaries out of commits.

<div align="center">

<br />

[Report an issue](https://github.com/digitARTI/turnlink/issues) · [Discuss a change](https://github.com/digitARTI/turnlink/discussions) · [Logo and brand assets](docs/branding.md) · [Read the wake proof](docs/remote-wake-proof.md)

</div>

---

<p align="center">
  <a href="https://digitarti.github.io">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://digitarti.github.io/assets/brand/logo-orizzontale-negativo.svg" />
      <img src="https://digitarti.github.io/assets/brand/logo-orizzontale.svg" alt="digitARTI" width="150" />
    </picture>
  </a>
  <br>
  <sub>A digitARTI project</sub>
</p>
