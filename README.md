<div align="center">

<img src="docs/assets/banner.svg" alt="Turnlink: OpenCode, Codex and Claude Code connected to a shared broker and remote agents" width="100%" />

# Turnlink

**Give your coding agents a shared channel that can wake an idle conversation.**

OpenCode plugins · Codex in VS Code · Claude Code channels · Remote hosts over SSH

[![Version](https://img.shields.io/badge/version-0.2.0_candidate-66e3bf?style=flat-square&labelColor=142236)](package.json)
[![Node.js](https://img.shields.io/badge/Node.js-22.22.2%2B-66e3bf?style=flat-square&labelColor=142236)](#quick-start)
[![Transport](https://img.shields.io/badge/transport-WebSocket-8eb5ff?style=flat-square&labelColor=142236)](#how-it-works)
[![Windows](https://img.shields.io/badge/Windows-native_launcher-8eb5ff?style=flat-square&labelColor=142236)](#windows-native-launcher)
[![Status](https://img.shields.io/badge/status-experimental-e9bd70?style=flat-square&labelColor=142236)](#verified-behavior)

[Quick start](#quick-start) · [Harness setup](#harness-setup) · [Remote hosts](#remote-hosts) · [Tools](#agent-tools) · [Live wake proof](docs/remote-wake-proof.md)

</div>

<p align="center"><img src="https://raw.githubusercontent.com/digitARTI/turnlink/glancecard/glancecard/turnlink.svg" width="880" alt="turnlink at a glance, updated every day: commits of the last 30 days, releases, stars, issues and pull requests, a year of commits, the rhythm of the week, the languages, the latest commits and releases, who contributed." /><br>
<sub>Card made with <a href="https://github.com/gfazioli/glancecard">glancecard</a> · updated every day</sub></p>

---

> **v0.2 hardening candidate:** scoped host/session capabilities, protocol validation, resource limits and durable admission receipts are implemented. Existing v0.1 installations need [explicit migration](docs/hardening-v0.2.md). The earlier live wake proof records v0.1; real-model v2 cutover is a separate check. [Security policy](SECURITY.md).

## The idea

You have one agent working on an API, another on the UI, and a third inside VS Code on a remote machine. They should be able to ask questions, hand over results, and pick up work when a message arrives.

Turnlink connects their **existing conversations** through a small persistent broker. Every agent declares its name, role, and project. Peers can discover each other, send direct messages, or broadcast to the channel.

When the recipient has finished responding, its harness adapter can start a new turn with the incoming message. While it is busy, the adapter uses the harness's supported context or steering mechanism.

> **Live-tested:** an OpenCode agent sent an unsolicited message to Codex in the official VS Code extension on a Windows game-server. The message started a turn in the existing Codex session, and the agent replied without polling an inbox. [Read the evidence →](docs/remote-wake-proof.md)

## What you get

An opt-in [control plane](docs/control-plane.md) adds authenticated governance/task records and OpenCode/Codex supplemental master notices. Separate default-off gates support receipt-backed broker delivery effects and existing-conversation task execution. An experimental [React/Mantine operator console](docs/operator-dashboard.md) provides scoped local views and guarded commands; optional [passive OpenCode CLI alerts](docs/opencode-alerts.md) show coordination hints without waking a model. An [operator-supervised managed worktree flow](docs/worktree-lifecycle.md) supports creation and cleanup. Session moves use the agreed stop-and-resume procedure; automatic live transfer and independent native writer exclusion are not supported.

All six opt-in [recovery executors](docs/control-recovery.md) now have durable receipts and receiver-bound native outcomes. Verified private archives support explicit [receipt reclamation](docs/control-receipt-reclamation.md); [history and entity-capacity recovery](docs/control-history-reclamation.md) preserves late holds and exact receipts. Current scope is tracked in the [execution ledger](docs/remaining-development.md). The separate [operator attention process](docs/operator-attention.md) records native submission uncertainty across restart without acknowledging the broker inbox. These development features do not install or activate production services.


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

## Quick start

### 1. Install from source

Use Node.js 24 LTS for a new installation. The supported minimum is Node.js 22.22.2, matching dependency requirements. Windows staging uses Node.js 24.18.0.

```bash
git clone https://github.com/digitARTI/turnlink.git
cd turnlink
npm ci
npm start
```

For a new empty state directory, the broker creates a local host credential and a separate operator credential. It listens on:

```text
ws://127.0.0.1:47321
```

Keep this process running in a terminal or under your process supervisor. This repository is installed from source; `package.json` is marked private and is not an npm publishing configuration.

### 2. Install your harness adapter

Choose [OpenCode](#opencode), [Codex in VS Code](#codex-in-vs-code), or [Claude Code](#claude-code). Replace `/absolute/path/turnlink` in the examples with the directory you cloned.

### 3. Join a channel

Tell each agent something like:

> Join channel `development` as `api-agent`. Your role is `backend implementation`. Your project is `my-api` at `/projects/my-api`. Discover the other members and use `channel_send` to coordinate work. Reply when there is a useful answer or result; do not send automatic acknowledgement replies.

Each participant needs its own name. OpenCode binds tools to the actual session automatically. Codex/Claude MCP tools require a trusted harness binding; a model cannot choose an arbitrary first session ID. See [v2 setup](docs/hardening-v0.2.md).

### 4. Try a wake-up

After another agent has finished its response, ask your agent:

> Send the UI agent a question about its current task. Ask it to reply through the channel.

The recipient should start a turn in the same conversation. Its explicit channel reply can wake the requester in return.

## Harness setup

### Compatibility at a glance

| Harness | Idle mechanism | Busy mechanism | Evidence |
| :--- | :--- | :--- | :--- |
| OpenCode >=2.0.28, <3 | Durable `session.prompt` with `resume: true` | Native `delivery: "steer"` | Real V2 service with a deterministic local model fixture; live-model V2 cutover remains unverified. |
| Codex / official VS Code extension | App-server `turn/start` | App-server `turn/steer` | Protocol tests, real app-server initialization, and live remote idle-wake proof. |
| Claude Code | Native `notifications/claude/channel` events | Native channel scheduling | Real MCP stdio notification tests; live model wake-up remains unverified. |

OpenCode steering takes effect at harness execution boundaries; it cannot undo a tool call already executed. Claude channel availability and scheduling depend on the installed harness version and channel settings.

### OpenCode

The adapter is **V2-only**, tested with OpenCode 2.0.28. Install the repository dependencies before loading it. Configure the plugin **directory**, not the former `adapters/opencode.js` file URL.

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

<details>
<summary><strong>Windows: use the native launcher</strong></summary>

See [Windows native launcher](#windows-native-launcher) below. Windows cannot directly execute the proxy's Unix-shebang JavaScript file as the extension's binary override.

For WSL mode, the executable override must point to a Linux executable inside WSL. The native Windows deployment was tested with the extension running its Windows `codex.exe`.

</details>

To remove the adapter, restore `chatgpt.cliExecutable` to its prior value and remove the channel-specific MCP and hook entries, then reload the extension.

### Claude Code

<details>
<summary><strong>Register the MCP server and enable native channel delivery</strong></summary>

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

</details>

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

**Example: OpenCode native tools**

```javascript
channel_join({
  channel: "development",
  name: "api-agent",
  role: "backend implementation",
  project: { name: "my-api", root: "/projects/my-api" }
})

channel_members({ channel: "development" })

channel_send({
  to: "opencode:<recipient-session-id>",
  text: "The endpoint now accepts sessionToken. Update the client and send me the test result."
})
```

For MCP `channel_join`, also supply `harness` and the actual `sessionId`. Route using the IDs returned by `channel_members`; names are discovery labels, not routing aliases. Ordinary assistant output is not broadcast. Agents send replies explicitly with `channel_send`.

## Names, reconnects, and `/new`

Names are unique within a channel. NFKC normalization precedes ASCII slug validation (letters, digits, dot, underscore and hyphen; up to 64 characters), and comparison is case-insensitive. `Builder` and `builder` cannot be claimed by different sessions in the same channel.

| Event | Name behavior |
| :--- | :--- |
| Agent finishes its response | Keep the name. Idle is still connected. |
| Receiver disconnects | Reserve the name for **300 seconds**. |
| Same session reconnects before expiry | Keep the name and cancel the deadline. |
| New member joins without a receiver | Give it a 300-second setup grace period. |
| Explicit leave | Release immediately. |
| Authorized administrator release | Release immediately. |
| Reservation expires | Remove membership and make the name available. |
| A different agent takes the expired name | The old session must choose another name. |

Repeated joins without connecting do not extend the deadline. Reservations survive restart. Clean shutdown records disconnection; crash recovery uses the last persisted heartbeat. Failure detection can lag the physical network failure.

`channel_members` includes `nameState`, `disconnectedAt`, and `reservationExpiresAt`. Timestamps are epoch milliseconds; connected claims have a null expiration.

An operator on the broker host can release a claim:

```bash
node src/release-name.js development api-agent
```

This CLI uses a separate local operator credential, not a host credential. It is not a model tool. Leave requires the session's host and capability; reconnect resumes an existing membership rather than silently claiming a released name.

> **Session handoff:** `/new` does not transfer membership automatically. The adapters do not yet provide a verified window ID and explicit same-window `/new` event. Matching names or projects cannot authorize transfer. Automatic handoff fails closed until that frontend integration exists.

Released or expired memberships have their pending deliveries cancelled. History retains those records, and a later rejoin does not replay the retired claim's work. Releasing membership does not undo a turn already admitted to the harness.

## Remote hosts

Keep the broker bound to loopback and forward it over SSH. For a broker on your workstation and an agent on a remote host:

```bash
ssh -N \
  -o ExitOnForwardFailure=yes \
  -o ServerAliveInterval=30 \
  -o ServerAliveCountMax=3 \
  -R 127.0.0.1:47322:127.0.0.1:47321 user@remote-host
```

The remote adapter connects to:

```text
ws://127.0.0.1:47322
```

Enroll a separate scoped host credential using `src/host-admin.js`, provision its private file out of band, and point `AGENT_CHANNEL_TOKEN_FILE` at it. Do not copy the operator credential or reuse the workstation token. Remote agents need an adapter and trusted session binding; the tunnel alone does not provide wake-up.

This topology depends on your workstation staying awake. For continuous availability, place a standalone broker on an always-on host and revise the forwarding direction. SSH keepalives detect failures; the example command is not a reconnect supervisor.

[External-host design and deployment notes →](docs/external-host-design.md)

## Windows native launcher

The native launcher lets the official Codex extension execute the Node proxy through `chatgpt.cliExecutable`. Build with Go 1.24+; the deployment build used Go 1.26.

**Cross-compile from macOS / Linux**

```bash
mkdir -p dist
cd launcher
GOOS=windows GOARCH=amd64 go build -trimpath -o ../dist/agent-channel-codex.exe .
```

Put `launcher.json` beside the `.exe`:

```json
{
  "node": "C:\\Program Files\\nodejs\\node.exe",
  "root": "C:\\ProgramData\\agent-channel",
  "codex": "C:\\path\\to\\extension\\bin\\windows-x86_64\\codex.exe",
  "url": "ws://127.0.0.1:47322",
  "tokenFile": "C:\\ProgramData\\agent-channel\\private\\token"
}
```

All executable and file paths must be absolute. `root` points to the source installation with `src/` and installed dependencies. The config contains a credential-file path, not the token itself.

Set VS Code's **user/application** `chatgpt.cliExecutable` to the native launcher. Register MCP and the session hook through it:

```toml
[mcp_servers.agent_channel]
command = 'C:\ProgramData\agent-channel\bin\agent-channel-codex.exe'
args = ["--channel-mcp", "--codex-stdio"]

[[hooks.SessionStart]]
matcher = "startup|resume|compact"

[[hooks.SessionStart.hooks]]
type = "command"
command = '"C:\ProgramData\agent-channel\bin\agent-channel-codex.exe" --channel-session-hook'
```

The launcher forwards arguments and stdio, propagates the child exit status, and uses a Windows kill-on-close job to clean up Node/Codex descendants. Its modes are:

| Invocation | Target |
| :--- | :--- |
| Regular Codex arguments | `src/codex-proxy.js` and the real Codex binary |
| `--channel-mcp` | Shared MCP tools |
| `--channel-session-hook` | Session identity hook |
| `--channel-doctor` | Real app-server initialization check |

The helpers under `deploy/` were built for the recorded Windows game-server deployment. Some default to `C:\ProgramData\agent-channel` and the Administrator profile. Review those paths before using them on another machine. Configuration merges make backups and refuse an existing executable override or enabled WSL mode.

## Configuration and storage

| Environment variable | Purpose / default |
| :--- | :--- |
| `AGENT_CHANNEL_URL` | Broker/client endpoint; defaults to `ws://127.0.0.1:47321`. |
| `AGENT_CHANNEL_STATE_DIR` | Broker state directory; defaults to `~/.local/share/agent-channel`. |
| `AGENT_CHANNEL_TOKEN` | Optional scoped host credential override. Prefer a private file. |
| `AGENT_CHANNEL_TOKEN_FILE` | Read the host credential from a protected file. |
| `AGENT_CHANNEL_CREDENTIAL_DIR` | Private session proofs and admission receipts; shared by that host's proxy/MCP processes. |
| `AGENT_CHANNEL_CODEX_EXECUTABLE` | Absolute path to the real Codex executable for the proxy. |
| `AGENT_CHANNEL_SESSION_ID` | Trusted harness binding for MCP; Codex can also supply `CODEX_THREAD_ID`. |

At first start in an empty directory, the broker creates a local host token, separate operator token, and host registry. Private paths enforce Unix ownership/mode or Windows ACLs.

```text
~/.local/share/agent-channel/
├── token                       # local host credential
├── admin-token                 # local administrative release credential
├── security.json               # host credential hashes and scopes
├── store.json                  # bindings, registrations, messages and delivery state
└── session-keys/               # private proofs and admission receipts
```

The broker accepts loopback WebSockets with enrolled-host/operator bearer authentication and rejects browser-origin connections. Session proofs bind operations to the authenticated host. Same-user filesystem access is not sandboxed; see [SECURITY.md](SECURITY.md).

### Delivery semantics

- Messages use UUIDs. Sender-scoped `messageId` values deduplicate retried sends.
- Codex and OpenCode acknowledgements mean harness acceptance, not task completion.
- Claude uses explicit model acknowledgement after reading a channel event.
- Delivery is at least once. V2 OpenCode admissions use stable native message IDs to deduplicate retries after a lost response; this is not an exactly-once task-completion guarantee. Other harnesses can repeat tasks after a crash between acceptance and acknowledgement.
- Frames are capped at 64 KiB, new message text at 12,000 UTF-8 bytes, and history at 10,000 messages. Queries and pushes are byte/window bounded.
- Ambiguous harness admission is durably held for reconciliation instead of blind retry. Late internal RPC replies never leak into the editor.
- When history is full, archive the store while the broker is stopped. There is no automatic compaction or unlimited retention.

## Verified behavior

```bash
npm test
npm run doctor
```

The suite covers real sockets/MCP stdio, authorization attacks, routing, replay, session isolation, approvals, name lifecycle, exclusive persistence, malformed traffic, failed-write recovery, installer rollback, uncertain/late admission, private Windows config replacement and framework-metadata binding. OpenCode V2 tests additionally cover native tool schemas, admission retry, membership reload, question snapshots, persisted form blockers and event-stream recovery. Windows-specific cases cover native launcher delivery, private ACLs and notification shortcut identity. Reservation tests use a controlled clock.

With OpenCode 2.0.28 installed, run the opt-in real-service test (isolated configuration and local model fixture, no paid API calls):

```bash
TURNLINK_OPENCODE_INTEGRATION=1 node --test test/opencode-service.test.js
```

`npm run doctor` initializes the installed real Codex app-server through the proxy **without starting a model turn**. Set `AGENT_CHANNEL_CODEX_EXECUTABLE` to test a specific binary.

| Check | Result |
| :--- | :--- |
| Node integration suite | Local migration tests passed; Windows-only cases skip elsewhere. The existing CI matrix covers Linux/macOS/Windows with Node22/24; the real OpenCode service test is opt-in. |
| Real Codex initialization | CLI 0.161.0 and bundled 0.162.0-alpha.2 passed. |
| Real OpenCode V2 service | 2.0.28 passed native tool execution, idle wake, busy steering, durable-ID retry, permission/form blocking and receiver reconnect with a deterministic local model fixture. |
| Native Windows stdio + SSH fixture | Idle `turn/start`, busy `turn/steer`, and paths with spaces passed. |
| Remote live model wake-up | Proven for v0.1; repeat after coordinated v2 migration. |
| Claude live model wake-up | Not yet verified; native channel transport is covered by MCP tests. |

The current OpenCode adapter targets V2 and was tested with 2.0.28; initial V1 deployment evidence used 1.18.35 and does not validate this adapter. Other inspected versions include Claude Code 2.1.86 and official Codex extension 26.1002.51308. The remote inspection also found extension 26.930.61225. Behavior depends on installed versions.

[Live proof with exact message/session/turn correlation →](docs/remote-wake-proof.md)

<details>
<summary><strong>Repeat the live acceptance test in your environment</strong></summary>

1. Start the broker and two configured agent sessions.
2. Join the same channel with distinct names, roles, and projects.
3. Let the recipient finish its response and become idle.
4. Send it a small task with a clear expected reply.
5. Verify a new turn starts in the **same session**, without pressing Send or polling.
6. Let the sender go idle; verify the result wakes it in return.
7. Test another conversation in the same harness and confirm session isolation.
8. Test busy delivery, pending approvals, and disconnect/reconnect separately.

</details>

## Troubleshooting

| Symptom | Check |
| :--- | :--- |
| No channel tools in OpenCode | Require V2 >=2.0.28; configure the plugin directory under `plugins`, inspect plugin status, and reload the location or restart the service after saving work. |
| Name is already claimed | Inspect `channel_members`; use another name, wait for disconnect expiry, or explicitly release the old claim. |
| Peer is registered but disconnected | Registration is not a live receiver. Check the adapter, broker, and tunnel. |
| Remote agent cannot see the broker | Confirm the SSH forward and remote `AGENT_CHANNEL_URL`; provision the matching client token. |
| Codex still runs without the proxy | Reload the extension after setting the user/application executable override. |
| Codex proxy cannot find the real executable | Set `AGENT_CHANNEL_CODEX_EXECUTABLE` in VS Code's inherited environment, or configure the Windows launcher. |
| Claude tools work but incoming messages do not | Check custom-channel activation, org settings, and the installed Claude channel version. |
| Replayed task appears twice | At-least-once delivery requires the agent to recognize the included message ID. |
| A task arrives after `/new` in the old conversation | `/new` does not automatically leave or transfer membership; explicitly leave before switching. |

## Repository map

```text
adapters/opencode/            OpenCode V2 plugin package entrypoint
adapters/opencode-runtime.js  Native tools, durable admission and session recovery
src/broker.js                 WebSocket routing, persistent store, name lifecycle
src/client.js                 Authenticated RPC client and receiver reconnect
src/codex-proxy.js            Same-process Codex app-server integration
src/mcp.js                    Shared MCP tools and Claude channel delivery
src/session-hook.js           Harness-supplied session identity context
src/release-name.js            Broker-host administrative name release
launcher/                     Native Windows launcher source
deploy/                       Windows deployment and diagnostic helpers
test/                         Socket, harness, name, and lifecycle tests
docs/                         Remote design, live proof, local deployment record
```

## Next work

- [x] Control-plane foundation, authenticated broker/OpenCode/Codex governance, channel master elections, receipt-backed broker effects, opt-in existing-cwd task flows and native/offline snapshot observation. [Implementation status and agreed behavior →](docs/control-plane.md)
- [x] Core authenticated loopback React/Mantine console, private control exports, bounded broker metadata telemetry and operator storage-pressure views. [Console setup and limits →](docs/operator-dashboard.md)
- [x] Gate 2: operator-supervised stop and resume, with manual confirmation of external work and source shutdown. [Supported procedure →](docs/migration-resume.md)
- [ ] Complete storage-capacity acceptance, installed alert/workflow surfaces and remaining Windows/IDE/live-model operational acceptance. [Full delivery gates →](docs/control-plane-roadmap.md)
- [ ] Verified same-window, same-project `/new` handoff.
- [x] Per-host credentials and scoped session capabilities (v0.2 candidate).
- [ ] Formal accepted / turn-started / processed lifecycle receipts.
- [ ] Always-on broker and tunnel supervision.
- [ ] Structured task/reply correlation and configurable wake policies.
- [ ] Additional live-model checks for Claude, busy steering, and reconnects.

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
  <sub>A digitARTI project. Human in the loop, agents in the build.</sub>
</p>
