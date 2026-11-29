# Operators MCP Plugin

Policy-free dispatch tools for teammate CLIs: Codex for coding and Wingman co-research, and Gemini through `agy`.

This server dispatches explicit requests. Apply your own review and service-use policy.

## Tools

- `codex_plan`: Stage 1 plan-only Codex dispatch. Registers a named implementation session.
- `codex_implement`: resume the named session for Stage 2/4 implementation.
- `codex_critique`: resume the named session for Stage 3/5 self-review.
- `codex_exec`: one-shot fresh Codex call for quick work that does not need a registry entry.
- `codex_result`: fetch a background Codex job.
- `agy_ask`: one-shot Gemini-only analysis via `agy`.
- `operator_sessions`: list or inspect Codex implementation sessions.
- `wingman_ask`: create or resume a named Codex co-researcher session.
- `wingman_sessions`: list or inspect Wingman sessions.

## Codex Steering Pattern

### Staged work

Use the staged tools for non-trivial implementation:

1. `codex_plan`: make Codex inspect and plan without editing.
2. `codex_implement`: approve/refine the plan and let it edit.
3. `codex_critique`: ask Codex what is still missing.
4. `codex_implement`: apply accepted follow-up work.
5. `codex_critique`: ask once more, then stop when the returns diminish.

Fresh Codex dispatches (`codex_plan`, `codex_exec`) pass `-m gpt-6.1-sol` unless the call sets `model`. `codex_implement` and `codex_critique` resume on the model recorded for the session (sessions recorded without one resume on `gpt-6.1-sol`); `-m` is always passed on resume because `codex exec resume` without it runs on the CLI config default.

Use `codex_exec` for short one-shot analysis or mechanical dispatches where session continuity does not matter. Because it does not write a registry entry, a successful `codex_exec` does not require Codex to print a session UUID; when a UUID is present, the response metadata includes `codex_session_id`. Pass `cwd` explicitly; one-shot tools never inherit the server process directory.

Codex briefs and directives are always sent via stdin. Resume calls use the registered session cwd and put options before `resume`:

```text
codex exec --skip-git-repo-check --sandbox <mode> -c approval_policy=never resume <SID>
```

## Wingman co-research

The `operators:wingman` skill supports short multi-turn research dialog, per-exchange
journaling, and the five prompting modes below. It moved from the Mindsets plugin
to live alongside `wingman_ask` and `wingman_sessions`; enable Operators to use it.

Fresh sessions use `gpt-6.2-astra` with `low` reasoning effort by default. `new.effort` still overrides effort. Resume calls continue
the existing Codex session on its recorded model (`-m` is passed on resume
because `codex exec resume` without it runs on the CLI config default); a record
without a model resumes on `gpt-6.2-astra`. Session records are not rewritten. After updating the plugin cache, reconnect
the Operators dispatch MCP server and create a fresh named session to pick up the new default.

- `open-question`: explore tradeoffs and answer directly.
- `plan-first-critique`: state a plan, critique it, then recommend.
- `ask-first`: ask clarifying questions when the request is underspecified.
- `stress-test-my-conclusion`: try to break the user's conclusion.
- `synthesize`: compress evidence into a concise recommendation.

## Journaling

Pass `new.journal` when creating a session to append each turn:

```json
{
  "session": "wingman-api-plan",
  "message": "Stress-test this migration plan.",
  "mode": "stress-test-my-conclusion",
  "new": {
    "cwd": "/path/to/worktree",
    "journal": "/path/to/journal.md"
  }
}
```

The journal records timestamp, mode, user message, and Codex reply.

## Routing Policy

`agy` is Gemini-only. Non-Gemini model requests are rejected. `agy_ask` accepts optional `effort`: `gemini-3.1-pro` allows `low`/`high`, while `gemini-3.5-flash` allows `low`/`medium`/`high`. Both default to `high` when omitted.

`codex_exec` and `agy_ask` require `cwd` on every call.

## State

Default state: `~/.local/state/operators`

Override: `OPERATORS_STATE_DIR=/path/to/state`

Wingman keeps its existing separate state at `~/.local/state/wingman`, overridden
by `WINGMAN_STATE_DIR`. Session names never collide with implementation sessions.
`WINGMAN_CONFIG_PATH` still selects a Wingman config; the bundled default is now
`wingman-config.json` and preserves the previous settings. Recorded journal paths
and existing session records continue to work without moving or rewriting them.
Wingman uses `WINGMAN_CODEX_BIN`, falling back to `OPERATORS_CODEX_BIN`. Its fresh
sessions retain workspace-write with network disabled unless `new.network` is set.

Full logs live under `logs/`; tool responses return capped tails.

Current output sizes are small enough that the server buffers subprocess stdout/stderr before writing logs. That tradeoff is accepted for v1.

Background orphan detection is pid-only in v1: `codex_result` marks a running job orphaned when the recorded runner pid no longer exists. It does not prove process identity across pid reuse.

## Migration from the standalone Wingman plugin

Enable `operators@claudes-world-core` and remove the standalone Wingman plugin
entry. Reconnect the `dispatch` MCP server. Tool names are now
`mcp__plugin_operators_dispatch__wingman_ask` and
`mcp__plugin_operators_dispatch__wingman_sessions`; update tool permissions and
hook matchers accordingly. Keep existing Wingman state and journal files in place.

## Manual Smoke

`./smoke-stdio.sh` launches `bun server.bundle.js` without the test-only transport and checks `initialize`, `tools/list`, and session-listing calls over stdio, including both Wingman tools in the list and a successful `wingman_sessions` response. It is standalone and not wired into the harness; it may not run in this sandbox because of Bun stdin limitations.

## Standalone use and license

This directory is an independent plugin root. Enable it in your plugin host.
Owned code and content are MIT licensed; third-party terms remain in
`THIRD_PARTY_NOTICES.md`. Provider requirements are declared in `providers.json`.

Bun is required. The checked-in `server.bundle.js` includes the locked MCP SDK;
`bun run start` and `bash test-harness.sh` work without installing dependencies.
For development, run `bun install --frozen-lockfile` then `bun run build`.
`bun test` runs package-local unit tests. `bash test-harness.sh` also runs the
Wingman regression harness against the same bundle. No provider is called at startup.
External CLI authentication and billing are managed by the host; this plugin
neither provisions credentials nor silently switches providers. Tests use local
stubs only. Missing CLI calls return an error while session inspection still works.

The optional `agy` adapter must accept `--model MODEL --effort EFFORT`, optional
`--add-dir PATH` arguments, `--sandbox --dangerously-skip-permissions`, and `-p PROMPT`, and return analysis on stdout.
It is user-supplied: no private adapter repository or host installation is needed
for Codex or session-listing tools. `OPERATORS_AGY_BIN` can select an
implementation of that contract. Codex uses `OPERATORS_CODEX_BIN`. These optional accounts may incur charges.
