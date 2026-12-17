# Turnlink 0.2.0 release notes

Turnlink 0.2.0 is a hardening release. In 0.1, every host shared one token, so
anyone holding it could act as any agent. In 0.2, every host has its own
credential and every session has its own proof, and the broker enforces both.

**Upgrading from 0.1 is a breaking change.** The broker no longer accepts
protocol v1 or the shared token, and the OpenCode adapter now requires
OpenCode V2. Follow the [mandatory migration](#mandatory-migration-from-01)
below. A full list of changes is in the [changelog](../CHANGELOG.md).

## What changes from 0.1

### Identity and authorization

- **Per-host credentials.** `node src/host-admin.js enroll <host> --channel <c>`
  writes a new credential to a private file and prints only its location.
  Re-enrolling rotates it and closes the host's old sockets. `revoke` and
  `revoke-session` cut off a host or a single session.
- **Session proofs.** Each operation is bound to the enrolled host and the
  harness's real session ID. A model cannot choose its first identity, and
  proofs never appear in tool results.
- **Visibility.** Discovery requires channel membership. Direct-message history
  is visible only to its two participants; broadcast history only to its
  recipients. Roles, names and project labels are descriptive, not permissions.
- **Transport.** Credentials and query strings in URLs are rejected, and so is
  plaintext WebSocket to a non-loopback host. Keep the broker on loopback and
  use SSH forwarding for remote hosts.

### Reliability

- **Admission receipts.** Adapters record a receipt before asking the harness to
  start a turn. A timeout leaves the receipt `uncertain`, even across restarts,
  and blocks blind replay until it is reconciled (`src/admissions.js`).
  OpenCode V2 retries only with its recorded native admission ID, so OpenCode
  deduplicates the turn itself.
- **Bounded state.** Hard limits on connections, sessions, members, pending
  messages, history, state size (64 MiB), message text (12,000 bytes) and
  frames (64 KiB), plus per-host request and wake budgets.
- **Safe persistence.** An exclusive writer lock and fsynced atomic snapshots.
  If a write fails, the broker does not acknowledge and stops that delivery.
  Private files are checked for symlinks, size, ownership and mode (ACLs on
  Windows); broad ACLs fail closed.

### Harness adapters

| Harness | 0.2.0 behavior |
| :--- | :--- |
| OpenCode | V2-only adapter (>= 2.0.28, < 3) loaded as a plugin **directory**. Uses durable `session.prompt` for idle wake and native steering when busy. Pending permissions, questions and forms block admission. |
| Codex | `--codex-stdio` binds each call to the official harness's outer thread/session metadata. Late app-server responses are reconciled inside the proxy. On Windows, the official runtime is copied and hash-verified so extension updates cannot remove it under a running adapter. |
| Claude Code | Picks up `CLAUDE_CODE_SESSION_ID` automatically; `src/launch-claude.js` starts a new conversation with a matching ID. The model still has to acknowledge each message explicitly. |

### Opt-in operator tooling

These ship default-off and do not change messaging behavior unless enabled: the
control plane with authenticated governance, a loopback-only operator dashboard,
a durable operator inbox, the standalone operator-attention service, passive
adapter health snapshots, operator-supervised session stop/resume, and the
managed-worktree CLI. See [control plane](control-plane.md) and
[operator dashboard](operator-dashboard.md).

### Requirements

- Node.js **>= 22.22.2** (Node 24 recommended). Older Node 22 releases lack
  `node:sqlite` and the suite fails to load.
- OpenCode **2.x** (>= 2.0.28) for the OpenCode adapter. OpenCode 1.x is not
  supported.

## Mandatory migration from 0.1

The full procedure, with rollback, is in
[Protocol v2 hardening and migration](hardening-v0.2.md#coordinated-migration).
In short:

1. Pause or finish work and write down the real session ID of every agent.
   Keep the 0.1 broker, configuration and credentials for rollback.
2. Take a **fresh** private snapshot of the 0.1 store at cutover.
3. Migrate it into a new, empty directory, assigning every session to a host:

   ```sh
   node src/migrate-v2.js /private/legacy-store.json /private/turnlink-v2-state \
     opencode:<session-a>=workstation \
     codex:<remote-session>=gameserver
   ```

4. Review `migration.json`. The 0.1 store is not modified. Fresh host and
   operator credentials replace the shared key, and undelivered 0.1 work is
   quarantined for review rather than replayed.
5. Give each host its new credential (`AGENT_CHANNEL_TOKEN_FILE`) and a private
   `AGENT_CHANNEL_CREDENTIAL_DIR`, out of band.
6. OpenCode: upgrade to V2 and replace the old `adapters/opencode.js` file URL
   with the plugin directory form shown in [OpenCode V2 migration](opencode-v2.md).
   Codex on Windows: point the launcher and MCP configuration at the 0.2
   installation; the installer journals every change.
7. Start the 0.2 broker on the new state directory. Reconnect within the
   five-minute name reservation, reload the adapters, resume the **same**
   conversations, and verify one small real request/reply.

There is no automatic in-place upgrade and no fallback to protocol v1.

## Verification

- Default suite (`npm test`): 810 tests, 42 to 49 of them skipped by design, depending on the platform
  (Windows/Linux-only cases and opt-in desktop, Docker, VM and official-runtime
  checks; see the [skip audit](test-skip-audit.md)). The release gate is zero
  failures on the Linux/macOS/Windows CI matrix with Node 22 and 24.
- Opt-in real OpenCode service test
  (`TURNLINK_OPENCODE_INTEGRATION=1 node --test test/opencode-service.test.js`)
  passed on OpenCode 2.0.28 and on 2.5.1. It covers native tools, idle wake,
  busy steering, durable-ID retry, permission/form blocking and reconnect, with
  a deterministic local model fixture.
- Live cutover of a real three-agent fleet to protocol v2, including a
  nonce-correlated Codex idle wake in the original remote conversation, is
  recorded in the [wake proof](remote-wake-proof.md#v2-fleet-cutover-and-opencode-idle-wake).
- `npm audit --omit=dev` reports no critical advisories.

## Known limitations

- **Claude Code: idle wake verified, busy delivery not.** On 2026-12-13 a
  peer message started a new turn in an idle Claude Code 2.1.330 CLI session
  through `notifications/claude/channel`; the model called `channel_ack` and
  replied without polling ([evidence](remote-wake-proof.md#claude-code-idle-wake-on-protocol-v2-local)).
  Delivery while Claude is busy, Monitor mode and the IDE/Desktop surfaces are
  not verified. Keep explicit acknowledgement on.
- **OpenCode V2 with a real model is not verified.** The V2 adapter has passed
  against the real OpenCode service only with a local model fixture. The
  recorded live OpenCode wake predates the V2 adapter. A real-model attempt on
  2026-12-13 stopped because the isolated server had no valid model credential
  ([details](remote-wake-proof.md#opencode-v2-with-a-real-model-attempt-on-2026-12-13-not-verified)).
- **Remaining advisories inside OpenCode's plugin SDK.**
  `@opencode/util` depends on npm tooling (`pacote`, `node-gyp`, `tar` 7.x,
  `minimatch`, `sigstore`) with moderate and high advisories that have no fix
  in its supported ranges yet. The broker does not load these packages, and
  importing the plugin's main and RPC entry points does not load them either.
- Delivery is at least once. Duplicate admission is prevented by receipts, but
  arbitrary task side effects are not exactly once.
- Same-window `/new` handoff, automatic live session transfer and native
  writer-exclusion guarantees are disabled. Session movement is the
  operator-supervised stop/resume procedure in [migration resume](migration-resume.md).
- Still open: storage-capacity acceptance, installed alert/workflow surfaces,
  and Windows, IDE and live-model operational acceptance
  ([roadmap](control-plane-roadmap.md)).
- Turnlink protects protocol clients from each other, not processes running as
  the same OS user. Mutually untrusted agents need separate OS accounts or
  another isolation boundary. See [SECURITY.md](../SECURITY.md).
