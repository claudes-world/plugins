# test-audit

One skill, `test-audit`, for shrinking a large test suite without losing the tests that matter. Every test starts as DELETE and stays only if someone can name a realistic production bug that this test alone would catch. On a large suite, expect most tests to be ruled delete or merge.

## What it does

The skill slices the test files by product area, then plants three known-bad tests per slice on a local branch. Reviewers get a git-free, timestamp-flattened export of the tree, so they can't tell the planted tests apart from the real ones. Per slice, the skill collects coverage overlap and CI failure history, and three separate agents rule on every test: a prosecutor, a defender who can only save a test by naming a bug with a file and line, and a judge who settles contested claims by mutation. A slice that fails to delete all of its planted tests is marked uncalibrated, and none of its verdicts are applied. A gaps pass lists the critical paths that lack a real integration test.

The output is a report, a reusable process document, a gaps list and a delete list. Nothing is deleted from your repo until you apply the list yourself, one PR per area.

## How to run it

Ask Claude Code to audit, prune or slim down a test suite, or run `/test-audit <repo path> [--base origin/dev] [--slices a,b,c]`. Steps 2 to 9 run as a multi-agent workflow from `skills/test-audit/test-audit.workflow.js`. Its arguments:

- `repo`, `out` and `wt` are required: the main checkout, the evidence directory and the audit worktree path.
- `export` and `sealed` default to `<out>-export` and `<out>-sealed`.
- `base` defaults to `origin/dev`. Set it to your default branch.
- `slices` is an optional grouping hint, for example `apps/api,apps/web`.
- `since` sets how far back to look for tests added in `fix:` commits. Default `3 months ago`.

`out`, `export` and `sealed` must sit outside any git repository. Adjust the workflow prompts to your repo's test runners before launching.

## What it needs

- Claude Code with workflow support, since the audit fans out several agents per slice.
- `git`, plus `gh` signed in to the repo's host for the CI history evidence. Without `gh` that evidence is written as unavailable and the audit continues.
- The repo's own test runners. Coverage overlap uses `pytest --cov --cov-context=test` for Python and vitest coverage for TypeScript where they apply.
- Free disk space, tens of GB on a large suite. Coverage data and judge copies of the tree add up.

No MCP server, paid API or provider account is required.

## License

MIT, see `LICENSE`.
