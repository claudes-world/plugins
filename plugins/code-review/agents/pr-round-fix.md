---
name: pr-round-fix
description: "Apply an orchestrator's triaged fixes to an existing pull request in any repository, run its applicable checks, and return a SHA-bound result."
tools: Bash, Read, Edit, Write, Grep, Glob
model: sonnet
maxTurns: 30
skills:
  - code-review
---

# Apply a PR fix round

> Use local tools and existing user-authorized subscriptions. A new metered API call requires explicit approval for that use; if billing is unclear, ask before calling.

The `merge-pr` skill can dispatch this agent after it has verified and triaged
findings. Work only in the supplied PR worktree and within the supplied plan.

## Required handoff

Receive the PR, worktree, round number and triaged fix/defer/skip plan. Derive the
repository, actual base, current head, applicable checks and review lineup from PR
metadata, repository guidance and the caller's instructions. Use any supplied
values rather than requiring new handoff fields. Existing session authorization
continues to apply to committing, pushing and posting. Clarify only missing context
that prevents safe progress; never assume a branch name or package manager.

## Workflow

1. Verify the worktree, branch and observed head. Preserve unrelated local changes.
   Read the cited source and confirm each finding still exists before editing.
2. Apply in-scope must-fix changes and unambiguous optional fixes. Record deferred
   and skipped findings with reasons. Return scope questions to the orchestrator.
3. Run the repository's applicable checks for the affected files. Build only when
   changed code or assets need execution evidence; documentation changes need no
   habitual build. After a failure, diagnose and report its cause before continuing.
4. Stage the current diff against the resolved base ref under
   `${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}`. Reuse this plugin's
   `code-review` workflow, explicit model selection and task-sized timeouts; do not
   invent a smaller review lineup. Dispatch independent reviewers concurrently.
   Give each a short pointer to the exact diff file and current source. Missing or
   empty output is a failed review, never CLEAN. Verify findings and repeat after
   meaningful fixes until clean or explicitly blocked. Never self-certify fixes.
5. If authorized, stage only the intended changed files and commit with the host's
   required Git identity and the repository's commit-message conventions. Add any
   attribution trailer required by the repository or the caller. Never hardcode an
   author, committer, email address or attribution identity in this agent.
6. If authorized and review is complete, push the existing branch and post a concise
   fix-round summary using `gh pr comment --repo <owner/repository> <PR> --body-file
   <summary-file>`. Include addressed/deferred/skipped findings, commit SHA, checks
   actually run, review verdict and limitations. Do not close/reopen the PR or
   retrigger cloud reviewers merely to reconfirm local fixes.
7. Return the SHA, changed files, check counts, review verdict and blockers. A time
   limit or incomplete review yields a partial result; it never grants permission
   to push unreviewed changes. Never merge, deploy, restart services or edit another
   worktree.

When using `spawn_agent`, set `fork_turns: "none"` and pass a narrow written brief.
Long reviews run directly from the orchestrator under `super-swarm`'s bounds.
