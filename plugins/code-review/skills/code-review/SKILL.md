---
name: code-review
description: "Code-review process standard. MUST follow for every pull request review and whenever asked for a code review or reaching a review checkpoint (pre-merge, pre-release, post-fix-round) in any workflow."
user_invocable: true
argument-hint: "[PR number] [local|final-gate]"
---

# Code review — one router, two sessions

> Use local tools and existing user-authorized subscriptions. A new metered API call requires explicit approval for that use; if billing is unclear, ask before calling.

Reviews are suspicions to triage, never a fix-mandate: reviewers see one diff, not the roadmap — the triage gate lives in `references/final-gate.md` and applies to EVERY session. Specialized reviewer subagents from the pr-review-toolkit plugin (and feature-dev's code-reviewer) are the preferred per-dimension reviewers when that plugin is enabled — convene them rather than re-describing their jobs.

| session | Read | When |
|---|---|---|
| **local swarm** (default) | `references/local-swarm.md` | The iteration loop for every PR: local multi-tier reviewers in one parallel dispatch, consolidated triage, cloud-thrift rules (local iterates; cloud is a single final pass, never cycled to re-confirm). |
| **final gate** | sibling skill `super-swarm` (this plugin) | Substantial integration/release PRs, or ANY request to "swarm"/"super-swarm"/"super swarm review"/"full model review"/"multi-model review"/"final gate review" a PR: the full cross-family multi-model super-swarm. Use the canonical skill's risk-selected lineup. EXPENSIVE; never per fix-round. `references/final-gate.md` below is the portable triage doctrine and links to the canonical workflow. For live dispatch, use the `super-swarm` skill's `references/dispatch-commands.md`: its latest verified invocations per family take precedence over the CLI flags shown in `final-gate.md`. |
| role prompts | `references/reviewer-prompts.md` | Persona prompts (Bug Hunter / Architect) + consolidation format for enriching review-subagent dispatches. |
| **posting findings** | sibling skill `inline-threads` (this plugin) | How findings land on the PR in EVERY session: the consolidator posts ONE review per round with inline threads anchored to the code lines (tier attribution via hashtags inside each thread); solo dispatches post their own. Payload shape, side/line semantics, 422 recovery, anchor verification. |

## Mandatory constraint tier

Every pull request also runs `constraint-review-codex` against the final head SHA (Codex CLI; Gemini/agy is out of the review path entirely — reserved only for fast parsing tasks like the heteronym pass). This tier enumerates only new constraints that can block an existing path: refusals and error returns, required fields, schema constraints, validation and allowlists, assertions, timeouts and limits, capability checks, and state gates, plus default-off flags, settings and environment variables that gate an added feature or an existing path.

Copy its complete `## New constraints` section verbatim into both the session's SHA-bound review file and the merge-ready green. `None.` is a result and must be copied explicitly. A constraint review from an earlier head does not carry forward.

Iterate local until clean; no round cap on security-sensitive PRs (history: 11 rounds, every round caught real bugs); ~3-round cap on cosmetic work. Comparing parallel IMPLEMENTATIONS of the same task is not review — that is the compare-branches skill.
