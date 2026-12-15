# Turnlink reference

Operational reference moved out of the [README](../README.md): generic install steps for every harness, names and reconnects, remote hosts, the Windows launcher, configuration, verified behavior, troubleshooting and the roadmap.

## Install and first run (any harness)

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

Choose [OpenCode](../README.md#opencode), [Codex in VS Code](../README.md#codex-in-vs-code), or [Claude Code](claude-code.md). Replace `/absolute/path/turnlink` in the examples with the directory you cloned.

### 3. Join a channel

Tell each agent something like:

> Join channel `development` as `api-agent`. Your role is `backend implementation`. Your project is `my-api` at `/projects/my-api`. Discover the other members and use `channel_send` to coordinate work. Reply when there is a useful answer or result; do not send automatic acknowledgement replies.

Each participant needs its own name. OpenCode binds tools to the actual session automatically. Codex/Claude MCP tools require a trusted harness binding; a model cannot choose an arbitrary first session ID. See [v2 setup](hardening-v0.2.md).

### 4. Try a wake-up

After another agent has finished its response, ask your agent:

> Send the UI agent a question about its current task. Ask it to reply through the channel.

The recipient should start a turn in the same conversation. Its explicit channel reply can wake the requester in return.

## Agent tool examples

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

[External-host design and deployment notes →](external-host-design.md)

## Codex CLI launcher

For the interactive Codex CLI, Turnlink provides a launcher that connects the
terminal UI to its stdio proxy over an authenticated, loopback-only WebSocket.
The launcher runs the official Codex executable; it does not replace or patch it.
Configure the MCP server as shown in the
[README](../README.md#codex-in-vs-code), then set `AGENT_CHANNEL_CODEX_EXECUTABLE` to the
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

## Windows native launcher

The native launcher lets the official Codex extension execute the Node proxy through `chatgpt.cliExecutable`. Build with Go 1.24+; the deployment build used Go 1.26.

**Codex extension on Windows**

Windows cannot directly execute the proxy's Unix-shebang JavaScript file as the extension's binary override.

For WSL mode, the executable override must point to a Linux executable inside WSL. The native Windows deployment was tested with the extension running its Windows `codex.exe`.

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

The broker accepts loopback WebSockets with enrolled-host/operator bearer authentication and rejects browser-origin connections. Session proofs bind operations to the authenticated host. Same-user filesystem access is not sandboxed; see [SECURITY.md](../SECURITY.md).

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

With OpenCode 2.x installed, run the opt-in real-service test (isolated configuration and local model fixture, no paid API calls):

```bash
TURNLINK_OPENCODE_INTEGRATION=1 node --test test/opencode-service.test.js
```

`npm run doctor` initializes the installed real Codex app-server through the proxy **without starting a model turn**. Set `AGENT_CHANNEL_CODEX_EXECUTABLE` to test a specific binary.

| Check | Result |
| :--- | :--- |
| Node integration suite | Local migration tests passed; Windows-only cases skip elsewhere. The existing CI matrix covers Linux/macOS/Windows with Node22/24; the real OpenCode service test is opt-in. |
| Real Codex initialization | CLI 0.161.0 and bundled 0.162.0-alpha.2 passed. |
| Real OpenCode V2 service | 2.0.28 and 2.5.1 passed native tool execution, idle wake, busy steering, durable-ID retry, permission/form blocking and receiver reconnect with a deterministic local model fixture. |
| Native Windows stdio + SSH fixture | Idle `turn/start`, busy `turn/steer`, and paths with spaces passed. |
| Remote live model wake-up | Codex: proven for v0.1 and again on protocol v2 after the coordinated fleet cutover ([evidence](remote-wake-proof.md#codex-v2-busy-delivery-and-idle-wake-proof)). |
| Claude live model wake-up | Idle wake verified on protocol v2 with Claude Code 2.1.330 (CLI, development channel): new turn from the channel, `channel_ack`, reply without polling ([evidence](remote-wake-proof.md#claude-code-idle-wake-on-protocol-v2-local)). Busy delivery, Monitor mode and IDE/Desktop surfaces not verified. |
| OpenCode V2 live model | Not yet verified; a 2026-12-13 attempt stopped at the model credential ([details](remote-wake-proof.md#opencode-v2-with-a-real-model-attempt-on-2026-12-13-not-verified)). |

The current OpenCode adapter targets V2 and was tested with 2.0.28 and 2.5.1; initial V1 deployment evidence used 1.18.35 and does not validate this adapter. Other inspected versions include Claude Code 2.1.86 (2.1.330 for the live Claude wake) and official Codex extension 26.1002.51308. The remote inspection also found extension 26.930.61225. Behavior depends on installed versions.

[Live proof with exact message/session/turn correlation →](remote-wake-proof.md)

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

- [x] Control-plane foundation, authenticated broker/OpenCode/Codex governance, channel master elections, receipt-backed broker effects, opt-in existing-cwd task flows and native/offline snapshot observation. [Implementation status and agreed behavior →](control-plane.md)
- [x] Core authenticated loopback React/Mantine console, private control exports, bounded broker metadata telemetry and operator storage-pressure views. [Console setup and limits →](operator-dashboard.md)
- [x] Gate 2: operator-supervised stop and resume, with manual confirmation of external work and source shutdown. [Supported procedure →](migration-resume.md)
- [ ] Complete storage-capacity acceptance, installed alert/workflow surfaces and remaining Windows/IDE/live-model operational acceptance. [Full delivery gates →](control-plane-roadmap.md)
- [ ] Verified same-window, same-project `/new` handoff.
- [x] Per-host credentials and scoped session capabilities (v0.2.0).
- [ ] Formal accepted / turn-started / processed lifecycle receipts.
- [ ] Always-on broker and tunnel supervision.
- [ ] Structured task/reply correlation and configurable wake policies.
- [ ] Additional live-model checks for Claude, busy steering, and reconnects.
