---
name: merge-pr
description: "Check review evidence, CI, merge authority and the current head before merging a pull request in any repository."
user_invocable: true
argument-hint: "<PR number or URL> [--repo owner/repository]"
---

# Merge a pull request

> Use local tools and existing user-authorized subscriptions. A new metered API call requires explicit approval for that use; if billing is unclear, ask before calling.

Use the consuming repository's branch, review, release and approval policy. Discover
its default branch and the PR's actual base; never assume `dev`, `main`, a package
manager, a release format or a particular reviewer service. A clean review is
supporting evidence; it does not grant merge or deployment permission.

1. Resolve the repository and PR, then record its base, head SHA, state, draft
   status and mergeability with `gh pr view`. Read applicable repository guidance
   and the user's instructions to determine who may merge and by which method.
   If authority is unclear, prepare the handoff and ask the operator.
2. Read all human and automated reviews and discussion, including paginated inline
   comments. Verify each claim against the current source. Classify findings as
   must fix, should fix, defer or skip, with reasons and follow-up links where useful.
   Existing cloud history is evidence; do not close and reopen a PR to retrigger it.
   Require only the reviewer services mandated by the repository's policy.
3. Obtain current-head independent code review at a depth appropriate to the change
   using `code-review` or `super-swarm`. Run `constraint-review-codex` at the same
   head, and copy its complete `## New constraints` section verbatim into the review
   artifact and merge handoff. Surface any refusal affecting an existing path,
   its requester, and any missing data. An unrequested blocking constraint needs
   a fix or explicit approval before merge.
4. Apply triaged fixes in the existing PR worktree, optionally delegating them to
   the bundled `pr-round-fix` agent. Supply the actual base ref, repository checks,
   allowed changes and push authorization. Review meaningful fixes again; an older
   clean verdict does not certify the new head.
5. Observe required CI at the exact head under consideration. CI may run in parallel
   with review. Failed, pending, missing, disabled or unavailable required checks
   block merge readiness; none is green. Report names and observation time. If the
   repository intentionally has no required CI, state that policy explicitly and
   report the applicable local verification. Resolve conflicts before merging.
6. Explain the actual trigger and resulting behavior in two to four sentences,
   including material external effects, reversibility and unresolved limitations.
   Bind this handoff and all evidence to the head SHA. Stop for unresolved must-fix
   findings or approvals required by repository policy or user instructions.
7. Immediately before an authorized merge, refresh the head, reviews and required
   checks. If the head changed, refresh the affected evidence under repository
   policy. Bind the merge atomically to the reviewed revision:
   `gh pr merge <PR> --repo <owner/repository> --match-head-commit <reviewed-SHA> <method>`.
   If the CLI cannot enforce that match, report the blocker rather than using an
   unbound merge command.
   Select `<method>` from `--merge`, `--squash` or `--rebase` according to policy.
8. Verify the resulting merged state and report the merge commit. Follow only
   explicitly authorized post-merge work. Merging alone does not authorize service
   restarts, deployment, branch deletion or changes to other worktrees.

Use [inline-threads](../inline-threads/SKILL.md) for anchored findings and
[branching guidance](../../references/branching-convention.md) as a portable aid;
explicit repository policy and current user instructions take precedence.
