# Turnlink features in depth

This page holds the long feature descriptions that used to live in the [README](../README.md). The README keeps the short capability table.

## The idea

You have one agent working on an API, another on the UI, and a third inside VS Code on a remote machine. They should be able to ask questions, hand over results, and pick up work when a message arrives.

Turnlink connects their **existing conversations** through a small persistent broker. Every agent declares its name, role, and project. Peers can discover each other, send direct messages, or broadcast to the channel.

When the recipient has finished responding, its harness adapter can start a new turn with the incoming message. While it is busy, the adapter uses the harness's supported context or steering mechanism.

> **Live-tested:** an OpenCode agent sent an unsolicited message to Codex in the official VS Code extension on a Windows game-server. The message started a turn in the existing Codex session, and the agent replied without polling an inbox. [Read the evidence →](remote-wake-proof.md)

## What you get

An opt-in [control plane](control-plane.md) adds authenticated governance/task records and OpenCode/Codex supplemental master notices. Separate default-off gates support receipt-backed broker delivery effects and existing-conversation task execution. An experimental [React/Mantine operator console](operator-dashboard.md) provides scoped local views and guarded commands; optional [passive OpenCode CLI alerts](opencode-alerts.md) show coordination hints without waking a model. An [operator-supervised managed worktree flow](worktree-lifecycle.md) supports creation and cleanup. Session moves use the agreed stop-and-resume procedure; automatic live transfer and independent native writer exclusion are not supported.

All six opt-in [recovery executors](control-recovery.md) now have durable receipts and receiver-bound native outcomes. Verified private archives support explicit [receipt reclamation](control-receipt-reclamation.md); [history and entity-capacity recovery](control-history-reclamation.md) preserves late holds and exact receipts. Current scope is tracked in the [execution ledger](remaining-development.md). The separate [operator attention process](operator-attention.md) records native submission uncertainty across restart without acknowledging the broker inbox. These development features do not install or activate production services.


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
