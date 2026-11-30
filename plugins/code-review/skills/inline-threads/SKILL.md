---
name: inline-threads
description: "Post code-review findings as inline PR review threads anchored to file+line via the GitHub reviews API — one atomic call per review with a summary body plus a comments array. Use whenever review findings are being posted to a PR (local swarm consolidation, super-swarm synthesis, or a solo reviewer dispatch): findings land as discussable, resolvable threads on the code lines instead of a wall-of-text comment. Covers the payload shape, side/line semantics, 422 bisect recovery, anchor verification, merged-PR posting, and the consolidated-poster doctrine (orchestrator posts ONE review, threads attribute tiers by hashtag)."
user_invocable: true
argument-hint: "<PR number> [repo] — post pending findings as inline threads"
---

# inline-threads — findings as PR review threads

> Use local tools and existing user-authorized subscriptions. A new metered API call requires explicit approval for that use; if billing is unclear, ask before calling.

Findings land as **inline review threads** (anchored to file+line), not a flat
comment. One summary body + N inline threads beats one wall-of-text comment:
each finding is discussable and resolvable in place, and the operator reads
reviews on the code.

## Doctrine: consolidated poster

Example: an operator who wants every finding resolvable in place asks for one
consolidated inline review.

**The review orchestrator consolidates first, then posts ONE inline review per
PR round.** Individual tiers/reviewers do NOT each post their own inline
review — three tiers finding the same bug must not produce three threads on
the same line. Instead:

- Reviewer tiers return findings with verified anchors (see "Getting
  anchorable line numbers" below) to whoever is consolidating.
- The consolidator dedupes, adjudicates severity, and posts **one review
  call** whose summary body carries the verdict + triage table and whose
  `comments` array holds one thread per surviving finding.
- **Attribution lives inside each thread**: name the tier(s) that found it
  with their hashtags (`#codex`, `#claude-subagent`, `#sonnet-5`)
  plus severity adjudication notes when tiers disagreed. The summary body
  lists all participating tiers. (`#gemini-flash`/`#gemini-pro` are retired;
  Gemini/agy is out of every review session.)
- **Solo dispatch exception**: when a single reviewer is dispatched alone (no
  consolidation step — e.g. a one-off codex review), that reviewer's wrapper
  posts its own inline review directly, signed with its hashtag.

## The one reliable API

`gh pr review` cannot place inline comments. Use the REST reviews endpoint —
it creates the summary body AND all inline threads in a single atomic call:

```bash
mkdir -p "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"
cat > "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/review-payload.json <<'EOF'
{
  "commit_id": "<FULL 40-char head SHA of the PR>",
  "event": "COMMENT",
  "body": "**Local multi-tier review** · round <R> · head `<short-sha>`\n\nVerdict: NEEDS_FIXES (<H> HIGH, <M> MEDIUM)\n\n<triage table>\n\n<verified-sound section>\n\n#<tier-hashtags>",
  "comments": [
    {"path": "apps/foo/bar.py", "line": 123, "side": "RIGHT",
     "body": "**[HIGH]** issue — why it breaks, concrete failure scenario. #codex #sonnet-5"},
    {"path": "apps/foo/baz.py", "start_line": 40, "start_side": "RIGHT", "line": 44, "side": "RIGHT",
     "body": "**[MED]** multi-line finding spanning 40-44. #claude-subagent"}
  ]
}
EOF
gh api "repos/<owner>/<repo>/pulls/<N>/reviews" --input "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/review-payload.json
```

Rules that make it work (each one learned the hard way):

- **`commit_id` must be the PR head SHA** (full 40 chars), not the merge
  commit. Get it: `gh pr view <N> --json headRefOid --jq .headRefOid`.
- **`side: "RIGHT"` + head-revision line number** for added/changed lines;
  **`side: "LEFT"` + base-revision line number** for findings on DELETED
  lines. `line` is a real file line number, NOT a diff position.
- **The line must appear in the PR diff.** A line the diff doesn't touch →
  the whole call fails 422 `pull_request_review_thread.line must be part of
  the diff`. The call is all-or-nothing: on 422, bisect — drop/relocate the
  offending comment(s) and put the orphaned finding in the summary `body`
  instead (prefix `(not inline-anchorable)`).
- `event: "COMMENT"` always. Never `REQUEST_CHANGES`/`APPROVE` — agents don't
  gate merges, humans do; APPROVE from the shared `claude-do` identity is
  meaningless and misleading.
- Works fine on **merged/closed PRs** (post-merge reviews) — same call.
- **One review call per PR round.** Never per-finding singleton reviews
  (N notification emails, N review rows).

## Getting anchorable line numbers out of reviewers

Dispatch prompts must require findings as `[SEVERITY] path:line — issue` where
`line` is the **head-revision** line number, with the line content QUOTED so
the consolidator can verify, and `DELETED:`-prefixed findings for removed code
(→ LEFT + base numbering). Verify every anchor before posting:

```bash
# does head line 123 contain what the reviewer says it does?
git show <headRefOid>:apps/foo/bar.py | sed -n '123p'
# is that line actually in the PR diff?
grep -n "<quoted content>" <staged-diff-file>
```

A reviewer that hands back prose without verifiable anchors gets its findings
posted in the summary body only — **never guess an anchor**.

## Failure handling

If the review call fails after one bisect attempt, fall back to the flat
`gh pr comment` format (see local-swarm.md's per-tier protocol) and report the
failure upstream — never silently drop findings.
