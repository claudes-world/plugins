# PR review cycle

Rules for a pull request's review rounds that the skills do not already spell out. The sessions, tiers, round caps and triage gate live in `SKILL.md`, `local-swarm.md`, `final-gate.md` and the `merge-pr` skill.

## When the full cycle applies

Run the full review cycle for any feature PR into `dev` and any fix PR into a feature branch when the change is more than about 20 lines or touches security-sensitive code. Typo fixes, comment-only changes and docs get a lighter pass.

## Check every finding against the current head

A review comment describes the code the reviewer saw. After two or more fix rounds, most early comments are already addressed but still sit in the PR conversation. Before you classify a finding as MUST FIX or SHOULD FIX during multi-round or batch triage:

1. Note the commit SHA (or time) the comment was made on.
2. List later commits with `gh pr view <N> --json commits`.
3. For each later commit, read the message and diff. Does the message cite the finding? Does the diff touch the commented file and line?
4. If either is true, read the current code at that line. If the issue is gone, classify the finding as SKIP (already addressed).
5. Classify as MUST FIX only when the issue is present at the current head.

A later CLEAN verdict from any reviewer means a commit in between fixed earlier findings. Track which findings it cleared.

Every fix-round brief built from triage starts with step 0: check that each finding still exists at HEAD, and stop with no changes if none do.

## Rounds without convergence

If a PR goes five review rounds without converging, tell the user about the loop. When the work runs unattended with no human available, keep going. Either way, work on other tasks while a fix round runs.

## Choosing the fix path

Fix inline on the feature branch when the round touches one to three files. Open a fix PR (`fix/<feature>-r<N>`, based on the feature branch, targeting the feature branch) when any of these hold:

- the fix touches four or more files;
- the fix is security-sensitive;
- the fix changes a module's public API;
- you want the fix's own review history as the record.

Later rounds on a fix PR push to the same `fix/<feature>-r<N>` branch. Do not open `-v2` branches. When the fix PR is clean, route it through the bundled `merge-pr` skill. Its repository policy, CI, authority and reviewed-head gates apply to fix PRs too. Delete a branch only with explicit authorization.

## Cloud reviewers and gh-pr-cycle

Cloud reviewers are not part of the default flow. Cloud reviewer bots (Gemini Code Assist, Copilot auto-review) run only on `pull_request.opened`, so later pushes get no new cloud review.

`${CLAUDE_PLUGIN_ROOT}/scripts/gh-pr-cycle <N>` is deprecated and kept for the rare case that needs one. It closes the PR and opens a new one on the same branch with the same title, body and base. Cloud reviewers have quotas: use them only as a final check, never per fix round.

## Lockfile conflicts after a sibling merge

When two open PRs both change `pnpm-lock.yaml` and one merges, the other conflicts. In a worktree on the conflicted branch, run `${CLAUDE_PLUGIN_ROOT}/scripts/gh-pr-rebase-lockfile` (add `--base <branch>` when the base is not `dev`). It starts a normal merge without committing, resolves only a conflict in the exact root lockfile, runs `pnpm install` and commits the result. It stops for source conflicts or an existing merge. It does not push. Inspect the affected diff, then push only when authorized.

If source files conflict, inspect and resolve them separately before proceeding; the helper does not choose either side for source conflicts.

## Mistakes to avoid

- Treating one reviewer's CLEAN as final. Reviewers catch different bugs, and one CLEAN says nothing about the tiers that have not reported.
- Using an adversarial plan-review tool for PR code review. Those tools critique plans and architecture. For a PR, dispatch the review tiers with a "find real bugs" prompt.
- Starting three or more sub-agents within a couple of minutes. Bursts like that draw 529 overloaded errors. Stagger starts by 30 seconds or more, and wait five minutes after a 529 before retrying.
- Waiting for a reviewer process with `pgrep -f "<its command>"` in a polling loop. `pgrep -f` matches full command lines, including the polling shell's own, so the loop never ends. Start the reviewer in the background and `wait "$PID"`, or have it write a completion marker file and poll for that file.
