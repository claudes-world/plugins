---
name: compare-branches
description: "Comparing parallel implementations. MUST read whenever asked to compare, rank, or grade two or more branches, worktrees, or implementations of the same task, or to choose a base for a hybrid."
disable-model-invocation: true
---

# compare-branches — comparing parallel implementations

> Use local tools and existing user-authorized subscriptions. A new metered API call requires explicit approval for that use; if billing is unclear, ask before calling.

When 2-6 agents independently built the same feature and you need an honest comparison, this is the skill. Outputs are letter-graded + 0-10 scores per rubric dimension, ranked 1-N, and tagged with a perf judgment.

This skill is the canonical reference for cross-branch comparison. It includes the **exact commands** that work. Copy them, swap variable values, run.

---

## Inputs

- N worktree paths (2-6 contestants) built off the same handoff bundle / brief
- Knowledge of what the original goal was (or a path to GOAL.md / brief)
- ~30 minutes wall-clock + ~5-10$ of reviewer model spend

## Outputs

- `$COMPARISON_RUN_DIR/briefs/_rubric.md` — the rubric (you write this; one per comparison)
- `$COMPARISON_RUN_DIR/briefs/<reviewer>-brief.md` — per-reviewer dispatch brief with shuffled contestant order
- `$COMPARISON_RUN_DIR/outputs/<reviewer>-review.md` — each reviewer's review
- `$COMPARISON_RUN_DIR/<date>-comparison-dashboard.html` — synthesized cross-reviewer dashboard (use the `html-plan` skill to format)

## Reviewer lineup

A multi-reviewer comparison runs the Codex heavy tier:
`gpt-6-astra` + `gpt-5.6-sol` + `gpt-6.1-sol`, each a separate reviewer. The
orchestrator may drop to medium (`gpt-5.6-sol` + `gpt-6.1-sol`) for a small, low-risk
comparison. Always pass `-m`.

| # | Reviewer | Invocation | Notes |
|---|----------|------------|-------|
| 1 | `gpt-6-astra` | `codex exec -m gpt-6-astra ...` | Heavy tier only |
| 2 | `gpt-5.6-sol` | `codex exec -m gpt-5.6-sol ...` | Medium and heavy tiers |
| 3 | `gpt-6.1-sol` | `codex exec -m gpt-6.1-sol ...` | Every tier. MUST pin `-m` on the other rows: the config.toml default is `gpt-6.1-sol`; unpinned = duplicate gpt-6.1-sol reviewer. |
| 4 | `claude-opus-4-6` | `claude --safe-mode --setting-sources user --print --dangerously-skip-permissions --model claude-opus-4-6 ...` | Works |
| 5 | `claude-opus-4-7` | `claude --safe-mode --setting-sources user --print --dangerously-skip-permissions --model claude-opus-4-7 ...` | Works |
| 7 (sub) | `claude-sonnet-4-6` | `claude --safe-mode --setting-sources user --print --dangerously-skip-permissions --model claude-sonnet-4-6 ...` | Substitute if a Codex reviewer errors |

## Flag-order rules (CRITICAL — common mistakes the skill exists to prevent)

These are the literal flag positions that work.

### codex exec (fresh dispatch)

```bash
codex exec -m <MODEL> --sandbox workspace-write -c approval_policy=never <SHORT-PROMPT-ARG>
```

- `-m <MODEL>` BEFORE `--sandbox`
- `--sandbox workspace-write` BEFORE `-c approval_policy=never`
- Prompt argument is LAST. **Short one-liner only, or pipe stdin** (see codex-implement skill — heredoc-as-argument is banned).

### codex exec resume

```bash
codex exec --sandbox workspace-write -c approval_policy=never resume <SESSION_ID> "<SHORT-PROMPT>"
```

- Sandbox flag + config flag BEFORE the `resume` subcommand. NOT after.
- Wrong: `codex exec resume <SESSION_ID> --sandbox workspace-write ...` → "error: unexpected argument '--sandbox' found"

### claude --safe-mode --setting-sources user --print (background-friendly dispatch)

```bash
claude --safe-mode --setting-sources user --print --dangerously-skip-permissions --model <MODEL> "<PROMPT>"
```

- `--dangerously-skip-permissions` is required for autonomous bash execution; without it the auto-mode classifier denies bash mid-run
- `--model` accepts `claude-opus-4-6`, `claude-opus-4-7`, `claude-sonnet-4-6`, etc.
- Output goes to stdout — capture with `> log.log`

### Review families

Use Codex and Claude for comparisons. Gemini/agy is reserved for parsing and is
not a comparison reviewer. Report unavailable selected reviewers as incomplete
coverage rather than silently substituting a forbidden family.

---

## Procedure

### Step 0 — Allocate one fresh comparison run

```bash
mkdir -p "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"
COMPARISON_RUN_DIR=$(mktemp -d "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}/comparison.XXXXXX")
export COMPARISON_RUN_DIR
mkdir -p "$COMPARISON_RUN_DIR"/{briefs,outputs,logs}
```

Record contestant head SHAs and a run identifier in the rubric and every review
brief. All references below use this fresh directory. Track each dispatched process
and its exit status; output existence alone does not prove completion.

### Step 1 — Write the rubric file

**Write the rubric ONCE per comparison.** This is the single source of truth all reviewers reference. Use the Write tool, not heredoc.

Create the briefs folder with `mkdir -p "$COMPARISON_RUN_DIR"/briefs`.
Path: `$COMPARISON_RUN_DIR/briefs/_rubric.md`

The rubric should specify:

1. **Context** — what was the goal? what was the handoff bundle?
2. **Rubric dimensions** — G (git hygiene) / A (architecture) / Q (code quality) / S (simplification) / B (industry best practices) / T (testing) / D (documentation) / C (correctness). Each gets a letter grade AND 0-10 score.
3. **Per-contestant output format** — exact markdown block reviewers must produce, including the performance judgment line (PROMOTE / NO ACTION / PIP / FIRE) with 2-3 sentence justification.
4. **Final ranking + spread analysis + cross-cutting observations** sections.
5. **Contestants** — list each contestant's worktree path with a one-line description of WHO/WHAT built it.
6. **Calibration notes** — adjust for context (sprint vs production). DON'T penalize contestants for known handoff bugs (e.g., a handoff with an incorrect destination: every contestant hit it).

Use the portable rubric above; create the run-specific rubric before dispatch.

### Step 2 — Generate shuffled per-reviewer briefs

Balance contestant order across reviewers so no contestant always appears first
or last. Use distinct permutations while available. If there are more reviewers
than `N!` (for example two contestants and five reviewers), reuse permutations
as evenly as possible; each ordering appears either floor(R/N!) or ceil(R/N!)
times. Do not require an impossible number of distinct orders.

Create the scratch tree first — Step 3's dispatch writes into all three:

```bash
mkdir -p "$COMPARISON_RUN_DIR"/{briefs,outputs,logs}
```

Write one brief per reviewer, each parameterized by:

| Parameter | Value | Notes |
|---|---|---|
| `reviewer` | Reviewer id from the lineup table above | Also names this reviewer's brief and output files |
| `order` | A permutation of the contestant ids | Distinct while possible; balanced reuse when R exceeds N! |
| `rubric_path` | `$COMPARISON_RUN_DIR/briefs/_rubric.md` | Identical for every reviewer: one source of truth |
| `brief_path` | `$COMPARISON_RUN_DIR/briefs/<reviewer>-brief.md` | What you write in this step |
| `output_path` | `$COMPARISON_RUN_DIR/outputs/<reviewer>-review.md` | Where that reviewer writes its review |
| `time_budget` | ~15-20 min of focused review | State it in the brief — quality over volume |

Each brief contains: a POINTER to the rubric (never a copy of it), the contestant
list in that reviewer's assigned order with each path and a one-line "who built
this" description, the output path, and the time budget.

Derive balanced orderings rather than transcribing a fixed table. For two
contestants, alternate AB and BA across the selected reviewers. Use the Write tool
for the briefs; they are files, not heredocs.

### Step 3 — Fan out all reviewers in parallel

The dispatch prompt is the SAME across all reviewers (only the brief path varies). Each reviewer reads the rubric + its own brief, then writes its output file.

**Pattern — short prompt argument referencing files. NO heredocs.**

```bash
mkdir -p "$COMPARISON_RUN_DIR"/{briefs,outputs,logs}
make_prompt() {
  local reviewer="$1"
  printf 'Read these two files first, then perform the comparison review described in them:\n- %s/briefs/_rubric.md\n- %s/briefs/%s-brief.md\n\nFollow the brief and its contestant order. Write your final review markdown to: %s/outputs/%s-review.md\nRead actual code, follow the rubric format, and take ~15-20 minutes.' "$COMPARISON_RUN_DIR" "$COMPARISON_RUN_DIR" "$reviewer" "$COMPARISON_RUN_DIR" "$reviewer"
}

# Codex gpt-6-astra (heavy tier)
nohup codex exec --add-dir "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}" -m gpt-6-astra --sandbox workspace-write -c approval_policy=never "$(make_prompt codex-gpt-6-astra)" \
  > "$COMPARISON_RUN_DIR"/logs/codex-gpt-6-astra.log 2>&1 &

# Codex gpt-5.6-sol (medium + heavy)
nohup codex exec --add-dir "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}" -m gpt-5.6-sol --sandbox workspace-write -c approval_policy=never "$(make_prompt codex-gpt-5.6-sol)" \
  > "$COMPARISON_RUN_DIR"/logs/codex-gpt-5.6-sol.log 2>&1 &

# Codex gpt-6.1-sol (every tier)
nohup codex exec --add-dir "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}" -m gpt-6.1-sol --sandbox workspace-write -c approval_policy=never "$(make_prompt codex-gpt-6.1-sol)" \
  > "$COMPARISON_RUN_DIR"/logs/codex-gpt-6.1-sol.log 2>&1 &

# Claude opus 4.6
nohup claude --safe-mode --setting-sources user --add-dir "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}" --print --dangerously-skip-permissions --model claude-opus-4-6 "$(make_prompt opus-4.6)" \
  > "$COMPARISON_RUN_DIR"/logs/opus-4.6.log 2>&1 &

# Claude opus 4.7
nohup claude --safe-mode --setting-sources user --add-dir "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}" --print --dangerously-skip-permissions --model claude-opus-4-7 "$(make_prompt opus-4.7)" \
  > "$COMPARISON_RUN_DIR"/logs/opus-4.7.log 2>&1 &


```

Note: the `make_prompt` shell function uses `printf` (not heredoc, not `cat <<EOF`). This is intentional. The PROMPT TEXT is short and references file paths — the briefs themselves live in files. This is the pattern that works under `nohup ... &` background dispatch.

### Step 4 — Verify all reviewers started

```bash
sleep 5
ps -ef | grep -cE "claude --print|codex exec"  # should be ≥ N reviewers (some have child procs)

for r in codex-gpt-6-astra codex-gpt-5.6-sol codex-gpt-6.1-sol opus-4.6 opus-4.7; do
  size=$(wc -c < "$COMPARISON_RUN_DIR"/logs/$r.log 2>/dev/null || echo 0)
  echo "$r: $size bytes"
done

# If a Codex log shows a model error (e.g. "not supported when using Codex with a ChatGPT account"),
# substitute sonnet-4.6 (use that reviewer's shuffle):
# nohup claude --safe-mode --setting-sources user --add-dir "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}" --print --dangerously-skip-permissions --model claude-sonnet-4-6 "$(make_prompt sonnet-4.6)" \
#   > "$COMPARISON_RUN_DIR"/logs/sonnet-4.6.log 2>&1 &
```

### Step 5 — Wait for completion

Reviewers take 5-30 minutes depending on contestant count and model. Each writes to `outputs/<reviewer>-review.md` when done.

Poll pattern (every few minutes):

```bash
ls -la "$COMPARISON_RUN_DIR"/outputs/
```

Synthesize the completed, nonempty outputs from this run and report failed or
unfinished reviewers explicitly as partial coverage. The unique output path and
retained per-reviewer brief bind each review to its expected contestant heads;
embedding those identifiers in the response is useful but not a new input
requirement. Never reuse a previous run's output or call partial coverage complete.

### Step 6 — Synthesize into a comparison dashboard

Produce the synthesis as standalone HTML with embedded CSS using local file writes.
No additional skill or service is required. If an `html-plan` skill is installed,
it is an optional formatting aid; otherwise write ordinary semantic HTML with
headings, tables and ranked cards. Escape reviewer text before inserting it into
HTML, label incomplete coverage, and link the retained evidence. The dashboard
should include:

- Podium / ranked cards (gold / silver / bronze styling)
- Cross-reviewer rank matrix (rows = contestants, columns = reviewers, cells = rank 1-N)
- Average score table per dimension per contestant
- Performance-judgment tally (how many reviewers said PROMOTE for each contestant, etc.)
- "Best architect", "best at security", "best at testing" — call out the contestant who scored highest in each dimension across reviewers
- Areas of reviewer AGREEMENT (high cross-reviewer overlap = high confidence)
- Areas of reviewer DISAGREEMENT (interesting questions to dig into)
- Open questions / followups

## Common pitfalls (the friction the skill exists to remove)

### `gpt-5.3-codex` "not supported on ChatGPT account"

Even though the model name is correct (`gpt-5.3-codex` — the literal model id, "codex" is part of the name), some ChatGPT-Plus / Codex-CLI account tiers don't have access. Don't waste time retrying — substitute sonnet-4.6 or another reviewer.

Probe the requested model with a minimal local CLI request; catalog visibility does not prove account entitlement.

### Heredoc-as-prompt-argument

Don't do this:

```bash
# WRONG — silent hang under run_in_background
codex exec ... "$(cat <<'EOF'
... long prompt ...
EOF
)"
```

Always:
1. Write the long content to a FILE (using the Write tool)
2. Pass a SHORT prompt argument that REFERENCES the file
3. Reviewer reads the file as their first action

The Step 3 dispatch uses `printf` with `%s` substitution to inline the full prompt as a single argument string — this works because the prompt is short (~5 sentences referencing file paths). For longer prompts use `cat brief.md | codex exec ...` (stdin pipe). NEVER heredoc-into-quotes-into-codex-arg under `nohup ... &`.

### Wrong codex resume flag order

```bash
# WRONG — "error: unexpected argument '--sandbox' found"
codex exec resume <SID> --sandbox workspace-write "..."

# RIGHT
codex exec --sandbox workspace-write -c approval_policy=never resume <SID> "..."
```

Sandbox + config flags belong to the `exec` subcommand, NOT `resume`. They go BEFORE `resume`.

### Missing `--dangerously-skip-permissions` on claude --print

Without it, the auto-mode classifier denies bash mid-run. The reviewer stalls indefinitely or aborts. Always include it for autonomous background dispatch.

### Forgetting per-reviewer order shuffle

If all reviewers see contestants in the same order, the first contestant gets disproportionate attention and the last gets reviewer-fatigue. Use 6 distinct permutations (see Step 2 table). This is the entire scientific point of "super-swarm".

## Calibration guidance for the rubric

When writing the rubric (Step 1), explicitly tell reviewers:

- **Do NOT penalize for known handoff bugs.** If your dispatch bundle has a bug (e.g., wrong chat ID), all contestants hit it; that's not their fault. Reviewers should judge how each handled the constraint.
- **Adjust for wall-clock context.** A 25-min sprint output is judged differently from a 4-hour deep build. Mention each contestant's elapsed time so reviewers calibrate.
- **Performance judgment grounding:** PROMOTE = "give this person more responsibility", NO ACTION = "meets bar, no action needed", PIP = "falls short on multiple dimensions", FIRE = "this code should not ship".
- **Letter grades should follow standard distribution.** A+ rare, F rare. Default expectation is B / C-range for typical work, A for distinguished, D for falling short.

## Companion skills

- `html-plan` — optional formatting aid when installed; the local HTML recipe above works without it.
- `code-review` (final-gate session) — the canonical 6-model PR-review skill that this comparison skill is modeled on. Re-read its lineup table for the latest verified CLI invocations.
- `codex-implement` — for codex dispatch patterns when reviewers need to be steered through multi-stage work. Reviews here are single-shot, but the flag rules apply.
- `code-review` (local session) — the cheaper 3-tier local swarm (Claude subagent + codex at the tier the orchestrator picks + Claude Sonnet 5 headless). Use when you only need a quick second opinion, not a 6-model comparison. (agy/Gemini is not part of this local swarm. Reserve it for fast parsing tasks, never reviews.)

## Time + cost budget

- Setup: 5-10 minutes (write rubric + briefs)
- Fanout: ~0 seconds (parallel background dispatch)
- Wait for completion: 10-30 minutes (depends on contestant count + reviewer depth)
- Synthesis: 10-15 minutes (read all reviews, produce HTML dashboard)
- Total wall-clock: ~30-60 minutes
- Cost: 5-10$ in reviewer model spend (rough estimate; varies with contestant count + diff size)

## Untrusted source configuration

Launch direct Claude reviewers with `--safe-mode --setting-sources user`. Safe
mode suppresses project instructions, hooks, skills, plugins and MCP discovery
while retaining ordinary subscription authentication, model selection, built-in
tools and permissions. Administrator-managed policy remains in force. Reviewers
read the staged brief and source as data; they do not need project startup
customizations. Use a CLI version supporting these flags; report unavailable
coverage rather than removing them. Do not substitute `--bare`, which changes the
ordinary authentication path.

See the official [Claude CLI reference](https://code.claude.com/docs/en/cli-reference#cli-flags)
and [untrusted project guidance](https://code.claude.com/docs/en/permissions#what-runs-before-you-trust-a-folder).
