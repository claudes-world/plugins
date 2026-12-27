# test-audit

One skill, `test-audit`, for shrinking a large test suite without losing the tests that matter. Every test starts as DELETE and stays only if someone can name a realistic production bug that this test alone would catch. On a large suite, expect most tests to be ruled delete or merge.

## What it does

The skill slices the test files by product area, then plants three known-bad tests per slice on a local branch. Reviewers get a git-free, timestamp-flattened export of the tree. The evidence they read (test counts, results, coverage overlap, the CI map) is made from that same tree, and history is given per file, so a planted test looks like its neighbours there too. A check compares each planted test with its two neighbours before any reviewer starts, and stops the run on a difference. Per slice, three separate agents rule on every test: a prosecutor, a defender who can only save a test by naming a bug with a file and line, and a judge who settles contested claims by mutation. Afterwards the verdict files and the reviewers' work logs are searched for any sign that someone could tell which tests were planted; each slice is marked blind, noticed but judged by content, or not blind. A slice that is not blind, or that fails to delete all of its planted tests is marked uncalibrated, and none of its verdicts are applied. A gaps pass lists the critical paths that lack a real integration test.

The output is a report, a reusable process document, a gaps list and a delete list. Nothing is deleted from your repo until you apply the list yourself, one PR per area.

## How to run it

Ask Claude Code to audit, prune or slim down a test suite, or run `/test-audit <repo path> [--base origin/dev] [--slices a,b,c]`. Steps 2 to 9 run as a multi-agent workflow from `skills/test-audit/test-audit.workflow.js`. Its arguments:

- `repo`, `out` and `wt` are required: the main checkout, the evidence directory (new and empty) and the path for the temporary worktree.
- `list` is required: a JSON file for the planted ids. Put it outside the folder that holds `out` and `export`, under a name that says nothing. It replaces the earlier `sealed` argument.
- `skill` is required: the path of `skills/test-audit`, where the check script `blind_check.py` lives.
- `export` defaults to `<out>-export`.
- `branch` names the local branch for the planted tests. Default `chore/tidy-tests`; it must not exist yet.
- `logs` is the folder with the session's transcripts, for the work-log check. Without it the report says that check is still to be done.
- `base` defaults to `origin/dev`. Set it to your default branch.
- `slices` is an optional grouping hint, for example `apps/api,apps/web`.
- `since` sets how far back to count fix commits per test file. Default `3 months ago`.

`out` and `export` must sit outside any git repository. The script refuses paths that contain planted, calibration, canary or audit. Adjust the workflow prompts to your repo's test runners before launching.

## What it needs

- Claude Code with workflow support, since the audit fans out several agents per slice.
- `git`, plus `gh` signed in to the repo's host for the CI history evidence. Without `gh` that evidence is written as unavailable and the audit continues.
- `python3` for the two blindness checks, standard library only.
- The repo's own test runners. Coverage overlap uses `pytest --cov --cov-context=test` for Python and vitest coverage for TypeScript where they apply.
- Free disk space, tens of GB on a large suite. Coverage data, the copy the evidence is run on and judge copies of the tree add up.

No MCP server, paid API or provider account is required.

## License

MIT, see `LICENSE`.
