# code-review plugin

Review **policy and doctrine** for multi-model swarm code review. This plugin is skills + sub-agents only — it deliberately ships **no MCP server**. Dispatch mechanics live in the `operators` plugin (policy-free CLI dispatch); this plugin teaches *when and how* to use them for reviews.

## Contents

### Skills
- `code-review` — the router: two review sessions (local 3-tier swarm for iteration, final-gate super-swarm for phase/security PRs), the reviewers-are-suspicions-not-mandates triage doctrine, and the pointer to pr-review-toolkit agents. References: `local-swarm.md`, `reviewer-prompts.md` and `pr-review-cycle.md`. Its `final-gate.md` reference holds triage guidance and points to the canonical `super-swarm` workflow.
- `test-audit` moved to its own public plugin, `test-audit@claudes-world-core` (repository `claudes-world/plugins`, `plugins/test-audit`). Install that plugin to run the audit; it does not need code-review.
- `super-swarm` — the canonical cross-family multi-model review workflow, including optional architecture critique, parallel CI and bounded background dispatch.
- `inline-threads` — the mandatory workflow for posting findings in every review session as consolidated, line-anchored PR threads.
- `merge-pr` — repository-neutral merge gate: current-head review, required CI, plain-language behavior summary and repository-defined authority.
- `compare-branches` — multi-model comparative review of two branches/approaches.

### Scripts
- `scripts/gh-pr-rebase-lockfile` — re-syncs a conflicted `pnpm-lock.yaml` after a sibling PR merges into the base branch.
- `scripts/gh-pr-cycle` — deprecated. Closes and reopens a PR so cloud reviewers run again; cloud reviewers are not part of the default flow.

### Sub-agents
- `code-review-codex` — Codex CLI reviewer (architectural/security/protocol bugs).
- `constraint-review-codex` — mandatory per-PR new-constraint enumeration, run on the local Codex CLI (Gemini/agy is reserved for fast parsing tasks like the heteronym pass, never for reviews).
- `super-swarm-orchestrator` — bounded wrapper for short phase reviews; long or release reviews run directly from the orchestrator.
- `pr-round-fix` — applies triaged fix rounds in the existing PR worktree.

## Relationship to `operators`

There is no formal plugin dependency mechanism — MCP tools are session-global once a plugin is enabled. For bounded, short reviews, prefer the `operators` plugin's typed tools (`codex_exec`, `agy_ask`) over raw CLI dispatch when it is enabled; every skill here also documents the direct-CLI fallback so this plugin works standalone. The `dev → main` flow instead follows the `skills/super-swarm/SKILL.md` background-dispatch recipe from the orchestrator's own turn: `agy_ask` provides no background option and cannot carry those release-gate legs.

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
