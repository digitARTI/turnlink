# Changelog

All notable changes to Turnlink are recorded here. Versions follow
[Semantic Versioning](https://semver.org/); while the major version is 0,
a minor release can contain breaking changes.

## [0.2.0] - 2026-12-17

Hardening release. **Breaking:** an existing 0.1 installation must be migrated
explicitly; there is no protocol-v1 or shared-token fallback. Read the
[release notes](docs/release-notes-0.2.0.md) before upgrading.

### Security

- Per-host bearer credentials replace the single shared token. `security.json`
  stores credential hashes, channel scopes, broadcast permission and revocation.
  A separate operator credential stays on the broker host.
- Every session operation carries a private 32-byte proof bound to the enrolled
  host and the real harness session ID. Proofs never appear in model tool results.
- The broker checks sender/receiver ownership, acknowledgements, leave and resume.
  Discovery requires channel membership. Direct-message history is visible only
  to its participants.
- Endpoint URLs cannot embed credentials or query parameters. Non-loopback
  plaintext WebSocket endpoints are rejected; use loopback or SSH forwarding.
- Resource limits on connections, sessions, members, pending messages, pushes,
  history, bindings, state size, text (12,000 UTF-8 bytes) and frames (64 KiB),
  plus per-host request, wake and connection-attempt budgets.
- Exclusive writer lock, fsynced atomic snapshots, and private-file checks
  (symlinks, oversized files, Unix ownership/mode, Windows ACLs).
- `ws` raised to `^8.23.2` (GHSA-37g9-w4hg-h9qr, memory exhaustion via automatic
  pong responses on the broker transport).
- `@opencode/plugin` 2.5.1 clears the critical advisories reachable through
  `@opencode/util` <= 2.5.0.
- Credential and session key files are published complete, so two processes that
  create the same key at once can no longer read it while it is still empty.
- CI audit (`npm run check:audit`) fails on every high or critical advisory except
  the reviewed `tar` 7 advisories, which reach Turnlink only through
  `@opencode/plugin` and are not loaded by it.

### Added

- Protocol v2 on the wire, store version 3.
- `src/migrate-v2.js`: migrates a 0.1 store into a new, empty state directory
  with explicit session-to-host ownership. The source store is never modified,
  and undelivered legacy work is quarantined for review.
- `src/host-admin.js`: enroll a host (re-enrolling rotates its credential),
  revoke a host, or revoke a single session.
- Durable admission receipts (`inflight`, `uncertain`, `accepted`,
  `not_admitted`) written before a turn is requested, and `src/admissions.js`
  to inspect and reconcile them.
- Codex: `--codex-stdio` mode binds each call to the outer thread/session
  metadata from the official harness, never to model arguments. Late app-server
  responses are reconciled inside the proxy.
- Claude Code: `CLAUDE_CODE_SESSION_ID` is used automatically; an explicit
  `AGENT_CHANNEL_SESSION_ID` must match it. `src/launch-claude.js` starts a new
  conversation with a matching ID.
- Windows: journaled installer with rollback (`deploy/rollback.js`), a
  hash-verified, content-addressed copy of the official Codex runtime and its
  companions, and a one-time `deploy/repair-codex-runtime.ps1`.
- Opt-in, default-off operator tooling: control plane with authenticated
  broker/OpenCode/Codex governance, loopback-only operator dashboard, durable
  operator inbox, standalone operator-attention service, passive adapter health
  snapshots, operator-supervised session stop/resume, and a managed-worktree CLI.

### Changed

- README shortened to a one-minute overview with a Claude Code quick start.
  Long feature descriptions moved to `docs/features.md`, full Claude Code setup
  to `docs/claude-code.md` and operational reference to `docs/reference.md`.
  `npm run check:links` verifies relative links in the README and docs.
- The OpenCode adapter is V2-only (OpenCode >= 2.0.28, < 3). Configure the
  plugin **directory** (`adapters/opencode`), not the former
  `adapters/opencode.js` file URL. OpenCode V1 is no longer supported.
- Node.js >= 22.22.2 is required (the control store uses `node:sqlite`).
  Node 24 is recommended.
- `src/release-name.js` now authenticates with the separate operator
  credential instead of the shared token.
- Host credentials are read from `AGENT_CHANNEL_TOKEN_FILE`; session proofs and
  receipts live in `AGENT_CHANNEL_CREDENTIAL_DIR`.

### Fixed

- The Claude MCP channel test no longer inherits `CLAUDE_CODE_SESSION_ID` from
  the shell running the suite. Running `npm test` inside a Claude Code session
  used to fail it.

### Known limitations

- Claude Code: live idle wake verified (Claude Code 2.1.330, CLI with the
  development channel); delivery while busy is not verified.
- OpenCode V2 with a real model is not verified; the real-service test uses a
  deterministic local model fixture (passed on OpenCode 2.0.28 and 2.5.1).
- Delivery is at least once. Arbitrary task side effects are not exactly once.
- Same-window `/new` handoff and automatic live session transfer are disabled.

## [0.1.0]

Initial prototype: a persistent WebSocket broker with OpenCode (V1), Codex and
Claude Code adapters, a shared host token and protocol v1.
