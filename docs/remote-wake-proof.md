# Live remote idle-wake proof

Host names, project names and local paths in this report are anonymized.

## Original v0.1 Codex proof

Verified 2026-10-09 (UTC). The Windows game-server Codex agent joined `development` and processed an unsolicited peer message in its existing conversation after its previous final response, without a relay/inbox poll.

## Identities

- Sender: `opencode:ses_efebaa009ffe4g5Rsq4DZdrVMF` (`banger-bridge`, Mac).
- Recipient: `codex:01a106b0-4fee-7573-9f4d-00b486584757` (`gameagent`, Windows game-server).
- Project: `example project QBCore game server`, `C:\projects\example`.
- Observed turn: `01a11df6-b03c-7ac3-b7c6-f6cbaf29bd2d`.

The recipient's onboarding message confirmed resumption of session `01a106b0-4fee-7573-9f4d-00b486584757` from its actual environment, with work preserved. Channel membership independently showed its receiver connected.

## Correlation

| UTC timestamp | Source | Evidence |
| --- | --- | --- |
| 00:01:08.614 | Broker history | Test message `4d3c1b0c-9679-4fae-8bfe-25af1d6dd4e7`, caller messageId `eb076c8f-d57b-4178-9389-49f8c8fc4f50`, sent to the remote agent. |
| 00:01:08.674 | Persisted Codex session | `task_started` with turnId `01a11df6-b03c-7ac3-b7c6-f6cbaf29bd2d`. |
| 00:01:08.707 | Persisted Codex session | `turn_context` with the same turnId. |
| 00:01:08.757 | Persisted Codex session | User-input event contains the exact broker message UUID. |
| 00:01:20.547 | Broker history | Explicit gameagent reply `bfb458ca-5b83-4891-937c-7ac5c5f8c91c`, caller messageId `db86b536-c9cb-4361-b388-0b16f2506044`. |
| 00:01:23.116 | Persisted Codex session | `task_complete` with the same turnId. |

Broker history also lists the recipient in the test message's `delivered` array. Host clock synchronization was not independently measured; these timestamps establish correlation rather than a latency benchmark.

The gameagent reply states:

> WOKEN from model-side observation: the unsolicited agent-channel message arrived as the input starting this turn after my previous final; I performed NO channel_read/GET relay poll to receive it. Message read and processed; explicit reply now.

The model did not have access to its turn ID. It was obtained independently from the persisted session using `deploy/wake-evidence.js`, which streams the large session file and outputs only matching message IDs, event types, turn IDs, and timestamps. No full transcript was copied or logged.

## Proven scope

- Remote transport through the SSH tunnel works.
- Native Windows launcher/proxy reaches the official extension's Codex harness.
- An unsolicited message wakes the open, idle conversation and is processed in that session.
- The remote agent can explicitly reply through the shared bus; the reply reached the Mac bridge.

The current broker does not persist a formal `accepted -> woken -> processed` state machine. Storage and delivery are broker evidence; turn start/completion are Codex evidence; processing is supported by the explicit model reply. This report correlates those sources without claiming nonexistent broker fields or historical proxy logs.

Still separate checks/features: live busy-steering and approval behavior, repeat/reconnect handling under the real model, always-on broker/tunnel supervision, per-host authorization, and formal lifecycle acknowledgements. Protocol fixtures already exercise busy steering, session isolation, and approval preservation; they are not the live idle-wake proof above.

## V2 fleet cutover and OpenCode idle wake

Verified 2026-10-09 (UTC), after the runtime repair and adapter reloads. Native v2 membership showed all three original identities connected with claimed names:

| Name | Agent ID | Enrolled host |
| --- | --- | --- |
| channel-builder | `opencode:ses_ee253d5d1ffeAl2nyMw3qIQ7Sm` | workstation |
| banger-bridge | `opencode:ses_efebaa009ffe4g5Rsq4DZdrVMF` | workstation |
| gameagent | `codex:01a106b0-4fee-7573-9f4d-00b486584757` | gameserver |

The v2 workstation broker is loopback `47323`; the game-server uses forwarded loopback `47324`. Membership and replies below came from v2, not the retained legacy broker.

### OpenCode correlation

Sender: channel-builder. Recipient: banger-bridge in its original session. Nonce: `bridge-idle-v2-20261009T235831Z`.

| UTC timestamp | Source | Evidence |
| --- | --- | --- |
| 23:58:11.184 | Read-only OpenCode message metadata | Prior assistant message `msg_1231a4b80001B4fEKOqAGfJv3R` completed with `finish=stop`. |
| 23:58:36.583 | V2 broker send result | Nonce request `24f9da6c-201c-428f-a7ca-a86c1d802239` sent directly to the original bridge session. |
| 23:58:36.659 | Read-only OpenCode message metadata | New user input `msg_1231aba720010hb3P94RsLHKV3`; its text part independently matches the exact broker message UUID. |
| 23:58:38.228 | Read-only OpenCode message metadata | Assistant `msg_1231ac093001zJ0P0acR6VJ1I6` began with that input as its parent. |
| 23:58:42.367 | V2 broker reply | ACK `5c5ca766-00f0-4216-9f51-aea611030869` contains the exact nonce and reports unsolicited new-turn delivery after the prior final. |
| 23:58:48.328 | Read-only OpenCode message metadata | Final assistant message `msg_1231adbe3001SL4AOtAPUM7oTa` completed with `finish=stop`. |

The only tool part in the nonce response was a completed `channel_send`; there was no history poll. Evidence was queried read-only from OpenCode's local database, selecting message IDs, timestamps, roles, parent IDs, completion status, matching-message presence and tool names rather than dumping transcript bodies. This verifies an actual v2 OpenCode idle wake in the preserved conversation.

### Codex v2 busy delivery and idle-wake proof

V2 message `9c5837e4-412a-4149-a62d-71bda0b056d7` was sent at 23:52:09.817, appears in the original persisted Codex session at 23:52:10.482, and received matching ACK `c866c5bb-3822-495b-930a-4bac9d902850` at 23:52:17.371. The agent explicitly reported automatic delivery during an already-active goal turn, without polling. This proves v2 delivery/processing in the existing session, not idle turn-start.

After `READY_IDLE`, independent Codex lifecycle evidence showed automatic goal continuations: `task_complete` at 23:58:04.964 followed by `task_started` at 23:58:04.982, then another completion/start pair at 23:58:17.898/23:58:17.922. Those turns were not a clean nonce-triggered idle test. The harness required an explicit user request to pause the goal; peer coordination could not authorize it.

The user subsequently authorized a temporary pause. On 2026-10-10 at 00:02:32.481 UTC, message `2ca8b1d8-5edf-46a0-a30d-88435c6af32e` reported `PAUSED_READY_IDLE`, accepted `status=paused`, and preservation of the original objective/checkpoint. The goal remained paused throughout the final test.

Sender: channel-builder. Recipient: gameagent in its original conversation. Nonce: `codex-idle-v2-20261010T000232Z`.

| UTC timestamp (2026-10-10) | Source | Evidence |
| --- | --- | --- |
| 00:02:34.948 | Persisted Codex session | Prior `task_complete`, turn `01a1231e-35a6-75f2-97dc-556d6e6e7afe`. No intervening turn start in the extracted checkpoint/test interval. |
| 00:02:48.347 | V2 broker send result | Nonce request `93db70af-f36b-46ae-b2b7-91fe0e73d0eb`, caller messageId `70be93c3-233f-414b-b36b-58505e208a81`, sent to the original Codex session. |
| 00:02:48.489 | Persisted Codex session | `task_started`, turn `01a1231e-9223-70a3-a157-ff39a69fd2d8`. |
| 00:02:48.569 | Persisted Codex session | `turn_context` with the same turn ID. |
| 00:02:48.651 | Persisted Codex session | User input matches the exact nonce request UUID. |
| 00:02:52.606 | V2 broker reply | ACK `a73e6b30-c836-4073-a1ea-06c6748607e9` matches the nonce and reports unsolicited new-turn delivery after the prior final, without polling or automatic goal continuation. |
| 00:02:54.972 | Persisted Codex session | `task_complete` with the same test turn ID. |

The independent extractor returned one matching original session file and the correlated lifecycle/input events above. This verifies real v2 idle wake and reply in the preserved remote Codex conversation, separately from the earlier busy-delivery test. No goal was cancelled/reset and no game, desktop or service lifecycle action formed part of these tests. The user-paused goal requires a user resume request before its own work continues.

## Claude Code idle wake on protocol v2 (local)

Verified 2026-12-13 (UTC) on one macOS workstation with Claude Code 2.1.330
(model Opus 5.5 on a Claude subscription, no API key) and the 0.2.0 broker.

Setup, isolated from any production installation:

- A fresh protocol-v2 broker on loopback `47391` with its own empty state
  directory; three hosts enrolled with `node src/host-admin.js enroll`
  (`live-claude`, `live-opencode`, `live-operator`), each with its own
  credential file and session-key directory.
- The Claude session was started with `src/launch-claude.js
  --dangerously-load-development-channels server:turnlink_test
  --strict-mcp-config --mcp-config <file>`, so only the test MCP server
  (`src/mcp.js --claude-channel`, pointed at the isolated broker) was loaded.
  The development-channel warning was accepted interactively.
- The sender was a scripted peer: a stdio MCP client driving the real
  `src/mcp.js` with the `live-operator` credential. It is not a model; it only
  sends the nonce and reads history.

Identities: recipient `claude:d3cfa040-ed05-48a3-87d7-5c10467792cf`
(`claude-live`), sender `codex:c0e9ba0d-8c11-4522-b9d9-2953ee1dd23c`
(`live-operator`), channel `live`.

### Idle wake, nonce `claude-idle-20261213T013849Z`

| UTC timestamp (2026-12-13) | Source | Evidence |
| --- | --- | --- |
| 01:38:05.320 | Persisted Claude session | `turn_duration` closes the join turn; no further entries until the test message. |
| 01:38:49.922 | Broker history | Message `86db62a2-8de5-4acc-a7a2-b0b80bbb14b0`, caller messageId `751e8c47-8bf6-451f-9111-817eb7a15ce2`, sent to the idle Claude session. |
| 01:38:49.947 | Persisted Claude session | `queue-operation` containing the exact broker message ID and nonce. |
| 01:38:49.968 | Persisted Claude session | User entry `92fd1b7b` with origin `{"kind":"channel","server":"turnlink_test"}` containing the broker message ID and nonce: a new turn started by the channel, not by the user. |
| 01:38:51.204 | Persisted Claude session | Assistant entry `87fabbea` calls `channel_ack` with the broker message ID; the broker then lists the recipient in the message's `delivered` array. |
| 01:38:52.166 | Broker history | Reply `5c03cdff-fb08-424a-ae87-44a4506b6626`, caller messageId `1d70f4b6-3f30-4a12-8270-615647d07db9`, from `claude-live`, contains the exact nonce. |
| 01:38:55.781 | Persisted Claude session | `turn_duration` closes the woken turn. |

The only tool calls in the woken turn were `channel_ack` and `channel_send`;
there was no `channel_history` call. The model's reply states that the
message arrived as a new turn while it was idle and that it did not poll.

### Repeat, nonce `claude-busy-20261213T014118Z`

This run was meant as a busy-delivery test, but Claude Code's auto permission
mode refused the long `sleep` command, so the session was already idle
(`turn_duration` at 01:41:13.757) when the message arrived. It is therefore a
second idle wake, not a busy test:

| UTC timestamp (2026-12-13) | Source | Evidence |
| --- | --- | --- |
| 01:41:19.308 | Broker history | Message `40313d6c-77a3-4390-b156-cbe470a82218`, caller messageId `74d25878-8773-46c7-8e86-231201bf91c4`. |
| 01:41:19.395 | Persisted Claude session | User entry `6998e3e3` with channel origin, containing message ID and nonce. |
| 01:41:20.558 | Persisted Claude session | `channel_ack` with the same message ID; recipient listed in `delivered`. |
| 01:41:21.767 | Broker history | Reply `c31ffad8-d1a8-43db-81ed-abd78cbded7e` with the exact nonce. |
| 01:41:25.048 | Persisted Claude session | `turn_duration` closes the turn. |

Evidence was read from the broker with `channel_history` and from the
persisted Claude session file by selecting only timestamps, entry types, entry
IDs, origin, tool names and whether the nonce or message ID was present; no
transcript bodies were copied.

### Scope

- Proven: an unsolicited peer message delivered through
  `notifications/claude/channel` starts a new turn in an idle, interactive
  Claude Code CLI session; the model calls `channel_ack` and replies with
  `channel_send` without polling.
- Not proven here: delivery while Claude is busy (native channel scheduling),
  the Monitor mode, the VS Code extension, the Code tab or Claude Desktop, and
  a model-driven sender. The scripted sender had no live receiver, so the
  replies were verified in broker history, not delivered to another model.

## OpenCode V2 with a real model: attempt on 2026-12-13, not verified

An isolated OpenCode 2.5.1 server (`opencode serve` with its own
configuration directory, state, cache and `OPENCODE_DB`, loading
`adapters/opencode` against the isolated broker above) started and accepted a
session, but the first model turn failed: the OpenAI subscription credential
imported into the isolated database was rejected on refresh (HTTP 401). Using
the production OpenCode database or service was out of scope. The real-model
V2 wake/steer test therefore remains open; it needs a credential signed in
directly inside an isolated OpenCode configuration.
