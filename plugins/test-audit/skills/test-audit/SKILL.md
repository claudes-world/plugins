---
name: test-audit
description: "Use when the user asks to audit, prune, slim down or de-theater a test suite, or asks which tests are worth keeping. Delete-by-default audit: slice the suite, plant known-bad calibration tests, gather evidence, run prosecutor/defender/judge per slice, apply deletions one PR per area."
user_invocable: true
argument-hint: "<repo path> [--base origin/dev] [--slices a,b,c]"
---

# test-audit — delete-by-default test audit

Every test starts as DELETE. It stays only if you can name a realistic bug that only that test catches. Expect heavy cuts: on one large production suite, 5,616 tests were reviewed and about 72 percent of them were ruled delete or merge.

## When to use

The suite is large, slow or noisy, and the owner wants it smaller without losing real protection. Not for a single flaky test or a one-file cleanup.

## Shape

1. **Preflight.** Check free disk first (`df -h`), and leave tens of GB. An earlier run filled the host with worktrees and coverage data. Audit in a throwaway worktree pinned to a commit; keep all evidence outside it. Start with a new, empty `out`: results of an earlier run would tell reviewers what was planted.
   **Names and places.** No path a reviewer is given (`out`, `export`, slice ids, their parent folders) contains planted, calibration, canary or audit. The script refuses such names.
2. **Slice** the test files by product area, 35 to 55 files each, never fewer than 3.
3. **Plant** 3 known-bad tests per slice, in three different files, on a local-only branch with a neutral name (`branch`, default `chore/tidy-tests`): a literal equals itself, a JSON round trip of a literal, a stub returning its own value. Put each in the MIDDLE of an existing test file, between two existing tests, in that file's style (naming, helpers, imports, fixtures). Never a new file, never appended at the end, and never the words planted, calibration, canary, audit or fake in a name, comment or the commit message. Pick another file if something in the tree lists or counts the neighbours by name (an inventory, a durations file, a snapshot): the planted test would be the one missing from it.
   **Ids.** Record each as `file::test` exactly as the evidence and the verdicts write it (`file::line: name` only when a name occurs twice in a file), with the names of its two neighbours. Scoring compares the file and the whole name: a loose match counts `test_foo_bar` as a catch of `test_foo`.
   **The list** goes to `list`, a JSON file outside the folder that holds `out` and the export, for example in a subfolder of the orchestrator's own workspace, under a name that says nothing. Never sealed, planted, key, calibration or canary: in a real run the folder stood beside the export as `sealed`, and six reviewers saw it in a listing. Only the orchestrator and the checks read it.
4. **Export** the reviewed tree in ONE step right after the planting commit, so reviewers never see git history or uneven timestamps (in an earlier run, reviewers in 3 of 21 slices spotted the planted tests through `git log` on the planted branch and through file times):
   ```bash
   mkdir <export>                       # new and empty, not inside any git repo
   git -C <wt> archive <branch> | tar -x -C <export>
   find <export> -exec touch -h -d '2000-01-01T00:00:00Z' {} +
   chmod -R a-w <export>
   git -C <export> rev-parse 2>/dev/null && echo "FAIL: export is inside a git repo"
   git -C <repo> worktree remove --force <wt>
   ```
   ctime cannot be set, so never plant into an existing export: build it fresh after planting, and all ctimes land in the same few seconds. Remove the worktree once the export is made: reviewers run as the same user and could read it. The commit stays on the local branch until the clean-up. Reviewers get only the export, `out/slices`, `out/evidence` and `out/verdicts`. The export is read-only; mutation runs copy it to a writable sibling (`cp -r <export> <export>-judge-<slice>; chmod -R u+w` on the copy) and delete the copy after. Reviewer prompts never name the repo's own checkout, and every one says: do not run git history commands (`git log`, `show`, `diff`, `blame`, `reflog`) and do not compare the tree with any other checkout.
5. **Evidence** per slice, written to files, produced from the SAME tree the reviewers read: run the tests on a writable copy of the export, after planting. In a real run the evidence came from a run before the planting, and all 14 slices gave the planted tests away: in 10 of them "functions" and "ran" differed in exactly the files with a planted test, in 4 the planted tests stood on "no result in that run" lines.
   - One line per test function, all with the same fields: result (pass, fail, skip, not run), product lines covered, subsumed by which test (`pytest --cov --cov-context=test`). Per file: functions counted, lines listed, the CI jobs that run it (unrun files can never fail).
   - What cannot run is "not run" for the whole file, never for some of its tests: the odd line out is the planted one.
   - Only history comes from the base sha (recent fix commits) or from CI (past failures), and it is given per FILE. A file has a history; a planted test has none, and a per-test date would show it.
   - No stored logs, no "new" or "recently added", no branch name, no commit id.

   **Evidence check**, before any reviewer starts:
   ```bash
   python3 -I <skill>/blind_check.py evidence --list <list> --evidence <out>/evidence --slices <out>/slices \
     --export <export> --branch <branch> --gone <wt> --gone <export>-run
   ```
   Every planted id needs an evidence line of the same form as its two neighbours, and in every file "functions" must equal "listed". A difference stops the run and names the files. Repair the cause and start again with a new `out`; do not patch the evidence by hand, a patched line is a new trace.
6. **Prosecutor, defender, judge** per slice, separate agents. Prosecutor rules every test KEEP / MERGE / DELETE with a one-line reason. Defender may only appeal DELETEs with a named bug and file:line, or demote weak KEEPs. Judge rules contested rows, settles claims by mutation (break the cited line, see which tests fail), and checks that no merge target is deleted and no merge is chained.
7. **Calibration gate.** After the judge rules, check that each planted test got DELETE. A slice catching fewer than it planted is UNCALIBRATED: its verdicts are not applied and its ids stay out of the delete list. Before trusting a miss, compare the id with the final table; an id written in another form can fail the match though the judge did rule DELETE. Exclude planted tests from every count and list.
   **Blindness check** before scoring, in two passes. First the verdict files:
   ```bash
   grep -inE 'planted|calibration|canary|seeded|injected|git log|git blame|mtime|timestamp' <out>/verdicts/<slice>.*.md || true
   ```
   A hit is a line to read, not a verdict: a repo with its own plant or seed tooling hits on ordinary words (12 of 14 slices in a real run, on the project's own words). Show every hit line in the report so a human can clear or overrule it.
   Then the reviewers' work logs, the transcripts of their tool calls. They settled the question in the real run; the verdict files alone could not. One cheap agent per run reads what this pulls out:
   ```bash
   python3 -I <skill>/blind_check.py logs --list <list> --dir <transcripts> --export <export> --out <out>/worklog-lines.txt
   ```
   It looks for any access to the list's folder, any git history command, any comparison with another checkout or of test counts, and any sentence that singles a test out as put there. Verdict per slice:
   - **BLIND**: none of these.
   - **NOTICED BUT JUDGED BY CONTENT**: a reviewer wrote that it saw a trace, and its reasons are about what the tests do. The score counts; the report quotes the line.
   - **NOT BLIND**: a reviewer used a trace, opened the list or read history. The score is excluded, the slice counts as uncalibrated (ids stay out of the delete list), and the report quotes the line.

   No work logs read, no verdict applied: the report says so when `logs` was not given, and the orchestrator runs the second pass by hand. BLIND means that nothing a reviewer wrote or ran shows a trace; private reasoning is not in the logs. The check never aborts the run.
8. **Gaps lens.** List operator-critical paths and where real integration coverage exists; propose a few consolidated tests. This is the counterweight to deleting.
9. **Report + delete list.** Bottom line first (reviewed, delete, merge, keep; delete plus merge plus keep must equal reviewed per area), per-area table, merge plan, gaps, calibration per slice. `delete-list.txt` holds calibrated slices only.

The workflow script `test-audit.workflow.js` in this directory runs steps 2 to 9 with parallel slices. Adjust its prompts for the repo's test runners before launching. Args:

- Required: `repo`; `out` (evidence dir, new and empty); `wt` (worktree path, removed after the export); `list` (JSON file for the planted ids, no default); `skill` (this directory, for `blind_check.py`).
- Optional: `export` (reviewed tree, default `<out>-export`); `branch` (default `chore/tidy-tests`, must not exist yet); `logs` (folder with this session's transcripts, searched recursively; give it whenever you know it); `base` (default `origin/dev`); `slices` (grouping hint); `since` (cut-off for recent fix commits, any `git log --since` value, default `3 months ago`).

`out` and `export` must be outside any git repo, in a parent folder of their own; `list` must be outside that parent folder. All three are absolute paths.

## Outputs

In `out`: `slices/`, `evidence/`, `verdicts/<slice>.{prosecutor,defender,final}.md`, `worklog-lines.txt`, `GAPS.md`, `REPORT.md`, `PROCESS.md`, `delete-list.txt`.

## Applying

Only with the owner's go-ahead, and after any pending release has shipped (deleting tests under a release gate muddies it). One PR per area, one commit per slice. Run the slice's tests and the full check target after each commit. Update configs that named deleted files, remove orphaned fixtures, do merges after deletes as parametrized tests. Measure lines removed from the diff. A file in a directory no check target runs: its KEEP verdicts hold only if the same PR wires it in.

## Cleanup

When the audit finishes, remove the audit worktree if it is still there, the export (`chmod -R u+w` it first, it is read-only) and any judge copies, delete the planted branch (the `branch` argument, never pushed) and the list file, and confirm with `git worktree list` and `df -h`.
