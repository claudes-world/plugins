# Shared review prompt

Stage this at `${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}/swarm-prompt-${PR_NUM}.txt` in Step 3. Every
reviewer in every family gets this same prompt. Write it with the variables
expanded (the unquoted heredoc in SKILL.md Step 3); the dispatch recipes send the
file as-is with `$(cat ...)`, so a literal `$PR_URL` would reach the reviewer.

```
Review this pull request: $PR_URL

The diff is at $CODE_REVIEW_SCRATCH_DIR/swarm-diff-$PR_NUM.txt and the source at head $HEAD_SHA is checked out at $CODE_REVIEW_SCRATCH_DIR/source.
```

The prompt is open-ended on purpose (ADR 0018): no checklist, no required
format or verdict line, no time limit and no limit on sub-agents. The second line
only says where the inputs are, for reviewers whose sandbox cannot reach GitHub.
When a dispatch captures the review in a file, the recipe names that file; the
prompt does not add rules about it.

## Architecture directive (opt-in only)

Append this to the shared prompt only for `--architecture`, for every reviewer:

> Also critique the architecture of the changed system and propose a way to
> improve or simplify it, or a rewrite if it is a bad decision.

Architecture proposals are advisory. The synthesis never lets them change the
code-review verdict or expand the fix scope on its own.
