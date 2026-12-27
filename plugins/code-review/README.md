# code-review plugin

Review **policy and doctrine** for multi-model swarm code review. This plugin is skills + sub-agents only — it deliberately ships **no MCP server**. Its direct CLI recipes include reviewer isolation, dispatch, completion checks and synthesis. No separate dispatch plugin is required.

## Contents

### Skills
- `code-review` — the router: two review sessions (local 3-tier swarm for iteration, final-gate super-swarm for phase/security PRs), the reviewers-are-suspicions-not-mandates triage doctrine, and the pointer to pr-review-toolkit agents. References: `local-swarm.md`, `reviewer-prompts.md` and `pr-review-cycle.md`. Its `final-gate.md` reference holds triage guidance and points to the canonical `super-swarm` workflow.
- `test-audit` moved to its own public plugin, `test-audit@claudes-world-core` (repository `claudes-world/plugins`, `plugins/test-audit`). Install that plugin to run the audit; it does not need code-review.
- `super-swarm` — the canonical cross-family multi-model review workflow, including optional architecture critique, parallel CI and background dispatch.
- `inline-threads` — the mandatory workflow for posting findings in every review session as consolidated, line-anchored PR threads.
- `merge-pr` — repository-neutral merge gate: current-head review, required CI, plain-language behavior summary and repository-defined authority.
- `compare-branches` — multi-model comparative review of two branches/approaches.

### Scripts
- `scripts/latest-codex-model` — prints the newest Codex Sol or Astra model name, which the Codex reviewers use.
- `scripts/gh-pr-rebase-lockfile` — re-syncs a conflicted `pnpm-lock.yaml` after a sibling PR merges into the base branch.
- `scripts/gh-pr-cycle` — deprecated. Closes and reopens a PR so cloud reviewers run again; cloud reviewers are not part of the default flow.

### Sub-agents
- `code-review-codex` — Codex CLI reviewer (architectural/security/protocol bugs).
- `constraint-review-codex` — mandatory per-PR new-constraint enumeration, run on the local Codex CLI (the constraint tier never uses Gemini/agy).
- `super-swarm-orchestrator` — bounded wrapper for short phase reviews; long or release reviews run directly from the orchestrator.
- `pr-round-fix` — applies triaged fix rounds in the existing PR worktree.

## Standalone review dispatch

Use the isolated direct CLI recipes in the skills for every review, including
short reviews. The general-purpose `operators.codex_exec` launcher does not
provide the isolation this workflow requires and is not a review dispatch path.
Codex uses a neutral runner with external tools disabled; Claude exposes only
reading/searching tools. Gemini runs as a swarm and super-swarm leg through `agy`
(newest Neon model, see dispatch commands); it is never the constraint reviewer. See [Codex isolation](skills/code-review/references/codex-isolation.md)
and [dispatch commands](skills/super-swarm/references/dispatch-commands.md).

## Source of truth

The plugin copies are the source of truth. Edit the installed plugin source instead of maintaining divergent project-local copies.

## Decisions

The reasons behind the rules in these skills are recorded as ADRs in `docs/adr/`.

## Scratch folder

The one setting is `CODE_REVIEW_SCRATCH_DIR`, defaulting to
`$HOME/.cache/code-review`. Override it in the environment.
See [scratch folder details](references/scratch-folder.md).

The plugin includes [portable review notes](references/review-notes.md) and
[branching guidance](references/branching-convention.md); private memory files and
checkouts are not required.

## License

MIT. See [LICENSE](LICENSE).

## Install

Install `code-review@claudes-world-core`. Requires Git and GitHub CLI for PR work;
reviewer CLIs and any specialist plugins are supplied by the user. Configure the
scratch directory with `CODE_REVIEW_SCRATCH_DIR`; no host-specific paths are needed.
The plugin ships no MCP server. Optional reviewer subscriptions and entitlements
are described in [providers.json](providers.json).
