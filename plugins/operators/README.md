# Operators MCP Plugin

Tools for teammate CLIs: Wingman co-research sessions on Codex, and one-shot Gemini analysis through `agy`.

This server dispatches explicit requests. Apply your own review and service-use policy.

## Tools

- `agy_ask`: one-shot Gemini-only analysis via `agy`.
- `wingman_ask`: create or resume a named Codex co-researcher session.
- `wingman_sessions`: list or inspect Wingman sessions.

## Wingman co-research

The `operators:wingman` skill supports short multi-turn research dialog, per-exchange
journaling, and the five prompting modes below. It moved from the Mindsets plugin
to live alongside `wingman_ask` and `wingman_sessions`; enable Operators to use it.

Fresh sessions use the newest Astra model with `low` reasoning effort;
`new.model` and `new.effort` override them. The model is read from
`codex debug models` at each start, which begins no turn and uses no quota.
Versions compare as numbers and hidden models are skipped. If no Astra model can
be read, `-m` is omitted, Codex uses its own default, and the `model` line of the
result says so.

Resume calls continue the existing Codex session on its recorded model (`-m` is
passed on resume because `codex exec resume` without it runs on the CLI config
default); a record without a model resumes on the newest Astra. Start a new
session to move to a newer model. Messages are sent via stdin and options go
before `resume`:

```text
codex exec --skip-git-repo-check -m <model> --sandbox <mode> -c approval_policy=never resume <SID>
```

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

`agy_ask` requires `cwd` on every call.

## State

Default state: `~/.local/state/operators`

Override: `OPERATORS_STATE_DIR=/path/to/state`

Wingman keeps its existing separate state at `~/.local/state/wingman`, overridden
by `WINGMAN_STATE_DIR`.
`WINGMAN_CONFIG_PATH` still selects a Wingman config; the bundled default is now
`wingman-config.json`. Recorded journal paths
and existing session records continue to work without moving or rewriting them.
Wingman uses `WINGMAN_CODEX_BIN`, falling back to `OPERATORS_CODEX_BIN`. Its fresh
sessions retain workspace-write with network disabled unless `new.network` is set.

Full logs live under `logs/`; tool responses return capped tails.

Current output sizes are small enough that the server buffers subprocess stdout/stderr before writing logs. That tradeoff is accepted for v1.

## Removed in 0.4.0

`codex_plan`, `codex_exec`, `codex_implement`, `codex_critique`, `codex_result` and
`operator_sessions` are gone, and this plugin no longer writes `jobs/`, `stdin/` or
`sessions/` records under the operators state directory. Old files there are left in place.

## Migration from the standalone Wingman plugin

Enable `operators@claudes-world-core` and remove the standalone Wingman plugin
entry. Reconnect the `dispatch` MCP server. Tool names are now
`mcp__plugin_operators_dispatch__wingman_ask` and
`mcp__plugin_operators_dispatch__wingman_sessions`; update tool permissions and
hook matchers accordingly. Keep existing Wingman state and journal files in place.

## Manual Smoke

`./smoke-stdio.sh` launches `bun server.bundle.js` without the test-only transport and checks `initialize`, `tools/list` and a successful `wingman_sessions` response over stdio. It is standalone and not wired into the harness; it may not run in this sandbox because of Bun stdin limitations.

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
for the Wingman tools. `OPERATORS_AGY_BIN` can select an
implementation of that contract. Codex uses `OPERATORS_CODEX_BIN`. These optional accounts may incur charges.
