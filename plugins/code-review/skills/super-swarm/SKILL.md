---
name: super-swarm
description: "Use whenever the user asks for swarm, swarm review, super-swarm, super swarm, full model review, multi-model review or final gate review of a PR. For super swarm plus architecture, super-swarm plus architecture or architecture super swarm, append the opt-in architecture directive to every reviewer. Covers local iteration and the cross-family final review gate."
user_invocable: true
argument-hint: "<PR number> [--full|--duo] [--reason <text>] [--architecture]"
---

# super-swarm — cross-family multi-model review gate

> Use local tools and existing user-authorized subscriptions. A new metered API call requires explicit approval for that use; if billing is unclear, ask before calling.

This skill holds the trigger keywords, the workflow standard, and the verified
per-family dispatch commands in one place. Do not use older copies of this process
from memory files or other skills; they carry dead CLI names and non-existent flags.
Read `references/dispatch-commands.md` for the exact per-family CLI invocations. Do
not improvise flags: wrong flags are the biggest source of silent 0-byte failures.

## Doctrine (non-negotiable)

Per [full review gate](../../references/review-notes.md#full-review-gate): the gold standard is
**specialists PLUS the full multi-model swarm — not either alone.** The swarm has
caught 3 HIGH findings on one PR (token-repr leak, widenable manager-scope, dry-run
auth fail-open) that the two specialists missed *after they had already passed the
PR clean*. Never substitute one for the other, never skip the
multi-model pass "to ship fast" on privileged work.

**Every PR targeting `main` passes this full gate** — the cross-family swarm plus
whatever specialists the PM adds, with all fixes implemented AND re-reviewed —
before it is called "green" and handed to the operator.

**Match depth to risk:**
- **Privileged / security / architectural / credential / auth / infra / irreversible
  surface → ALWAYS the full swarm**, even if every specialist and every fix-round came
  back clean.
- **Non-privileged, small, low-risk PRs → specialists + scaled-down duo** (2 reviewers)
  is enough. Don't burn 6-model quota on a docs typo fix.

**Gemini is a leg of this swarm and of swarm-review**, run through sandboxed
`agy` (invocation in `references/dispatch-commands.md`). If Gemini
quota runs out mid-swarm, continue without that leg and note it in the report; never
wait for a reset and never pay. This is a degrade, not a gate. The constraint review
stays on Codex.

**If Claude or Codex is unavailable, treat it as an INCIDENT and raise it to the
operator. Do not skip the leg.**

## The standard review workflow (NEVER break this)

This is the process every PR goes through. It is battle-tested; the only reason it
ever lapses is a skill/plugin reshuffle dropping the trigger — which is exactly why
this skill's description carries both "swarm" and "super swarm".

1. **Every PR is reviewed → fixed → RE-reviewed until green.** A fix round is never
   self-certified; after fixes land, reviewers run AGAIN before "green" (re-run ALL
   reviewers per round — [every reviewer after fixes](../../references/review-notes.md#every-reviewer-after-fixes)).
2. **Depth is the PM's (orchestrator's) discretion, by risk heuristic** — how deep and
   how many agents scales with: does it touch security, the messaging/comms layer, auth,
   an exec/injection surface, or something irreversible? → deep + many + full swarm.
   Surface-level / low-risk (docs, copy, isolated pure fn) → light (specialists + duo).
3. **A PR targeting `main` goes through the full gate above** — no exceptions, no
   cloud-reviewers-alone, no specialists-alone. Per-PR re-verify plus cloud reviewers
   does not count as this gate.
4. **Only then is it "green" and handed to the operator** for final review; the operator
   assigns cloud code reviewers (Copilot/Codex) at their discretion for important PRs.
5. **Never tell the operator a PR is "ready" if it has not been through the super-swarm + fix
   rounds.** Being asked to check a PR that skipped this wastes their time and breaks trust
   in the "ready" signal.

Home: this workflow lives in this plugin's `code-review` skill family, cross-linked from
`release-train` and `branching-convention` in the consuming project.

## Distinct from adjacent tools

- `/code-review` (this harness's built-in slash command) = single-pass local diff
  review at chosen effort. Not a substitute — it's one lens, not cross-family.
- `swarm-review` (local 3-tier: Claude subagent + codex + Claude Sonnet 5
  headless) = the **per-fix-round iteration loop**, used while a PR is still
  being worked. Cheap, frequent.
- **`super-swarm` (this skill) = the FINAL gate**, run once specialists + iteration
  are clean, right before merge/release. Expensive, infrequent, non-skippable for
  privileged surface.
- `release-train` skill, Phase 2 step 14, calls THIS skill as its post-merge /
  pre-release gate on privileged-surface-heavy releases ("comms/auth/exec").

## The process (order is the value)

### Step 0 — Specialists first

Dispatch both, in parallel, via the `Agent` tool:
- `pr-review-toolkit:silent-failure-hunter`
- `pr-review-toolkit:code-reviewer`

Discover these optional agents through the installed pr-review-toolkit plugin.
If it is unavailable, report the missing specialist coverage and follow the repository review policy.
Fix any findings, re-verify, THEN proceed to Step 1 regardless of how clean they came
back — specialists passing is not a signal to skip the swarm on privileged work.

### Step 1 — Risk gate: decide lineup

A release gate never runs Codex-only; the orchestrator dispatches the Claude leg (Opus) in parallel with the Codex leg.

Codex review tiers. The orchestrator judges the tier
by diff size and risk; each Codex model runs as a separate reviewer:

| Tier | Codex reviewers |
|---|---|
| Small | latest Sol |
| Medium | `gpt-5.6-sol` + latest Sol |
| Heavy / risky, and every full super-swarm | latest Astra + latest Sol + `gpt-5.6-sol` |

`${CLAUDE_PLUGIN_ROOT}/scripts/latest-codex-model` prints the latest Sol or Astra; see
[latest Sol and Astra](references/dispatch-commands.md#latest-sol-and-astra).

A full-lineup run below is always the heavy tier on the Codex leg.

- **Full lineup** (default for privileged/security/architectural, or ≥500 LOC net new,
  or a new surface: new service/contract/auth path/sponsor adapter): all families
  below (Codex + Claude, plus Gemini through `agy`, plus Grok). For the exact model list, read
  `references/dispatch-commands.md` — it is the single authority on which models
  are in the lineup, and restating a count here is how the numbers drifted apart
  in the first place.
- **Release gates**: honor additional lineup and approval requirements in the
  consuming repository. Run long reviews directly from the orchestrator's turn.
- **Duo** (`--duo`): one codex instance (latest Sol, the small tier) + one Claude Opus instance (`claude --safe-mode --setting-sources user -p ... --model opus`, run without plugins so the reviewer cannot load this skill and start its own swarm). Use only
  for small, low-risk, non-privileged diffs.
- Pass `--full` to force full lineup regardless of size heuristics; `--duo` to force
  scaled-down. Default is judgment against the criteria above — when in doubt, run
  full (asymmetric cost: a missed HIGH ships a bug; an extra review round is cheap).

### Step 2 — Pre-flight (before dispatching any model)

Resolve the repository and PR, then allocate a fresh run directory under the
configured cache. Narrow the existing `CODE_REVIEW_SCRATCH_DIR` setting to that run
and export it so every canonical dispatch inherits the same isolated inputs.
Repository, PR and round metadata are recorded in the run's `meta.json`.

```bash
PR_NUM=<N>
REPO=$(gh repo view --json nameWithOwner -q .nameWithOwner)
HEAD_SHA=$(gh pr view "$PR_NUM" --json headRefOid -q .headRefOid)
PR_URL=$(gh pr view "$PR_NUM" --json url -q .url)
mkdir -p "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"
REVIEW_CACHE_ROOT=$(cd "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}" && pwd -P)
RUN_DIR=$(mktemp -d "$REVIEW_CACHE_ROOT/swarm-${PR_NUM}-${HEAD_SHA}.XXXXXX")
export CODE_REVIEW_SCRATCH_DIR="$RUN_DIR"

# Inspect the exact PR revision without switching or resetting the caller's tree.
git fetch origin "pull/$PR_NUM/head"
git worktree add --detach "$RUN_DIR/source" "$HEAD_SHA"
cd "$RUN_DIR/source"
test "$(git rev-parse HEAD)" = "$HEAD_SHA"
mkdir -p "$RUN_DIR/swarm-pr${PR_NUM}-logs" "$RUN_DIR/reviews" docs/reviews

gh pr view "$PR_NUM" --json baseRefName,headRefName,title,state,mergeable,headRefOid
gh pr checks "$PR_NUM" || true  # Record CI; it is not a review prerequisite.
gh api "repos/$REPO/pulls/$PR_NUM/comments" --jq '.[] | {user: .user.login, path, line, body: .body[:200]}'
```

The `origin` used for the PR fetch must correspond to the resolved repository;
otherwise fetch its explicit remote URL. Verify both source and the staged diff
belong to the recorded PR head. If the head moves during staging, refresh metadata
and restage before dispatch. Every reviewer inspects that isolated source worktree. Codex launches from the
neutral runner with external tools disabled; see the dispatch reference.

**Stale-file exclusion is mandatory.** The private workflow's stale-file purge is
implemented by a new directory and worktree per round: no reviewer can see an old
round's reviews or overwrite another repository's same-numbered PR inputs. Do not
purge a shared PR-number directory or delete another running batch's artifacts.
Retain the run metadata and source association for the audit trail; clean up only
this run's worktree after its processes have finished, following repository policy.

Block review on merge conflicts or an unresolved human/bot must-fix comment.
CI is a merge gate, not a review prerequisite: start review in parallel with CI.
Failing, pending, missing, disabled or unavailable required CI blocks merge readiness,
not review. Record the head SHA, observation time, counts and failed/pending check
names. A clean review neither proves green CI nor authorizes merging.

### Step 3 — Stage diff + meta + prompt (once, shared across all reviewers)

All review scratch uses `CODE_REVIEW_SCRATCH_DIR`, defaulting to `$HOME/.cache/code-review`.
Use `references/dispatch-commands.md` for the per-family isolation and capture
recipe. Claude gets read access to the run; Codex receives absolute input paths
from a neutral runner without adding write directories.
Set an override in the environment so child processes inherit it.

```bash
mkdir -p "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"
PR_NUM=<N>
gh pr diff "$PR_NUM" > "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/swarm-diff-${PR_NUM}.txt
gh pr view "$PR_NUM" --json title,body,headRefOid > "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/swarm-meta-${PR_NUM}.json
```

Build `${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}/swarm-prompt-${PR_NUM}.txt` from
`references/review-prompt-template.md`: the open-ended prompt
`Review this pull request: <PR url>` plus where the diff and source are. No
checklist, required format or verdict line (ADR 0018). Write it with the values
filled in; the unquoted heredoc expands them, so no reviewer ever receives a
literal `$PR_URL`:

```bash
cat > "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}/swarm-prompt-${PR_NUM}.txt" <<EOF
Review this pull request: $PR_URL

The diff is at $CODE_REVIEW_SCRATCH_DIR/swarm-diff-$PR_NUM.txt and the source at head $HEAD_SHA is checked out at $CODE_REVIEW_SCRATCH_DIR/source.
EOF
```

**File-pointer dispatch only, never inlined-diff stdin.** Tell every reviewer to Read
the staged files itself; the `-p`/`--prompt` argument is only the short open-ended
prompt with the file paths. Piping `cat prompt diff | model` with >50KB stdin is a confirmed
silent-failure mode across codex and claude -p alike (prompt-echo, 0-byte
output, or — worst — a hallucinated review of an unrelated PR).

### Step 4 — Dispatch all families in parallel

**One single message, all Bash calls with `run_in_background: true`.** Sequential
dispatch wastes 30+ minutes per round for no reason.

**`fork_turns` on every `spawn_agent` dispatch.** When calling `spawn_agent`, set
`fork_turns: "none"` and hand the child a written handoff (brief file path plus the exact
task). Omitted `fork_turns` means "all": the child re-sends the whole parent context,
uncached, on every turn. Fork only when you literally want two parallel tasks that each
need the current context.

**Dispatch every reviewer from the ORCHESTRATOR'S OWN TURN** with
`run_in_background: true`. Reviewers have no time limit, and the orchestrator's
own turn is the only context that lets a reviewer run until it exits. This is a
correctness requirement, not a preference. On one release gate the two deepest
reviewers ran 727s and 827s, and those were the passes that found the
release-blocking defects.

The `super-swarm-orchestrator` subagent dispatches from inside a subagent, where a
foreground call ends at 600 seconds; a reviewer that runs longer is cut short.
Dispatching from your own turn avoids that.

- **Main loop + `run_in_background`** — correct. The harness re-invokes the main
  loop when a background task exits, however long the reviewer runs. This
  pattern has been validated 4-for-4.
- **Subagent + long dispatch** — broken. The harness does not reliably re-invoke a
  subagent when work it spawned finishes, and the subagent hits its own turn
  tolerance at roughly 10-11 minutes, abandons the dispatch, and closes its task
  as *completed*. The reviewer is orphaned, the transcript is empty, and the
  caller is told the swarm succeeded.

The second shape has burned 24 minutes and ~160k tokens on one swarm across three
spawned wrappers that produced **zero** sidechain lines and zero tool calls.
`references/final-gate.md` forbids it ("Do NOT wrap in a general-purpose subagent"),
and [long running reviewers](../../references/review-notes.md#long-running-reviewers) records four
reproductions (640s, 654s, 643s, 695s), every one silently "completed".

Foreground-inside-a-subagent is no escape either: the foreground call ends at
600s and cuts a longer review short. That trades silent zero-output for silent
truncation — the same lie, quieter.

Families (full lineup):

| Family | CLI | Models | Off/On Max quota |
|---|---|---|---|
| Codex | `codex exec -m <model>` | latest Astra + latest Sol + `gpt-5.6-sol`, one reviewer each (heavy tier) — invocation per `references/dispatch-commands.md` | Off (ChatGPT sub) |
| Direct Claude | `claude -p` | Sonnet / Opus (at least one required) | **On Anthropic Max** — required cross-family coverage; extra models are optional |
| Gemini | `agy -p --model gemini-4-neon-xhigh --sandbox` | One reviewer — invocation per `references/dispatch-commands.md#gemini-through-agy` | Off Max (Google sub); on quota exhaustion continue without it |
| Grok | `grok -p` | One reviewer, high reasoning effort | Off Max |

Exact invocation strings, sandbox flags, and every known write/output gotcha per
family are in **`references/dispatch-commands.md` — read it before dispatching, do
not reconstruct flags from memory.** The short version of why this matters: wrong
flags here don't error loudly, they produce a 0-byte or hallucinated review that gets
silently misread as "clean."

Reviewers have no time limit and no limit on sub-agents (ADR 0018). Wait for
each one to exit on its own. A reviewer that fails or runs out of quota is
dropped: the swarm continues with the others, never waits for a quota reset and
never pays.

### Step 5 — Verify completion and non-empty output

Every raw reviewer output goes in this run's fresh `$CODE_REVIEW_SCRATCH_DIR/reviews`
folder, never directly into `docs/reviews`. Wait for and record each process's
exit status. A successful completion plus a nonempty assigned output is required
before that leg counts as completed; a leftover committed review is never input.
After validation, copy completed reviews into `docs/reviews` for durable evidence.
Use only the validated current-run artifacts for synthesis.


```bash
wc -c "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/reviews/pr${PR_NUM}-codereview-*.md "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/swarm-pr${PR_NUM}-logs/*.log
```

- **A nonzero exit, empty response or missing assigned file means failed coverage.**
  Never recover a review from tool logs or partial stdout. Use the dispatch
  recipe's native final-response capture and validate its completion status.
- Do not wait on a failed or out-of-quota leg; synthesize from the others and
  name the missing reviewer.
- Never treat missing or failed coverage as a passing review.

### Step 6 — Synthesis (you do this directly, not a subagent)

Read each validated current-run final response. For every HIGH/MEDIUM finding, tabulate which models
flagged it. Cross-model overlap (2+ agree) = high confidence; single-model findings
are still logged, historically real often enough not to drop.

**On disagreement between reviewers** (per
[reviewer disagreement](../../references/review-notes.md#reviewer-disagreement)): never default by
reviewer identity — "trust opus" or "trust codex" are both wrong as blanket rules.
Verify each claimed mechanism against the actual code/runtime at HEAD. When
genuinely ambiguous after verification, take the stricter reading — a false HIGH
costs one fix-round of defensive code; a missed real HIGH ships a bug.

Write `docs/reviews/pr${PR_NUM}-synthesis.md`: verdict (CLEAN | NEEDS_FIXES), MUST
FIX / SHOULD FIX / DEFER / SKIP tables with file:line + models + severity, plus a
FEATURE-SUGGESTION section (reviewers are not planners: reviewer findings that
propose NEW features/capability/scope are never adopted into the fix round — file
each as a ticket in the project's issue tracker tagged `reviewer-suggestion` for the
operator's later review (a type label and a subsystem label are still required) and
list it there; this routing wins over DEFER for scope-expanding
findings regardless of severity; sole exception: security-related fixes to a
previously-shipped guarantee that silently breaks — leak, injection, auth bypass —
those are bugs, not features), per-model
verdict list, cross-model overlap stats. Post it: `gh pr comment "$PR_NUM" --body-file docs/reviews/pr${PR_NUM}-synthesis.md`.

**Then post the MUST FIX + SHOULD FIX findings as inline review threads** on the
code lines they anchor to — one atomic `gh api .../pulls/$PR_NUM/reviews` call,
each thread body naming the model(s) that found it — per the `inline-threads`
skill (this plugin): the synthesis comment is the round's record, the inline
threads are where the findings get discussed and resolved. Verify anchors
against the head before posting; unanchorable findings stay synthesis-only.
DEFER/SKIP/feature-suggestion items do NOT get threads (noise).

### Step 7 — Fix round, then re-run ALL reviewers (never a subset)

1-2 small findings → dispatch a fix round directly, don't gate on asking. Every fix
round re-dispatches **every** reviewer in the lineup, not just the ones that found
something — a model that was clean on R1 has been shown to catch a *different* bug on
R2 of the same diff ([every reviewer after fixes](../../references/review-notes.md#every-reviewer-after-fixes)). Repeat until
synthesis is CLEAN or only DEFER/SKIP remain. Fixes routinely introduce new findings
([fixes need review](../../references/review-notes.md#fixes-need-review)) — budget for it, don't treat round count
itself as a quality signal (bugs-per-round trending to zero is the signal, not the
round number).

### Step 8 — Never auto-merge

Synthesis and fix rounds are advisory. Refresh required CI for the reviewed head
and report the review verdict separately from CI and merge readiness. Name missing,
failed or unfinished reviewers; a partial lineup cannot be declared CLEAN. If the
head changed, name both SHAs and require evidence for the new head. Merge authority
comes from the consuming repository and the operator, never from this skill.

## Anti-patterns

- Running the full swarm on every fix-round — that's `swarm-review`'s job. Full swarm
  is the final gate, run once per cycle (plus re-runs if it found MUST FIX).
- Trusting a single model's "CLEAN" when others in the same round flag HIGH.
- Skipping the Step 2 stale-file exclusion — poisons codex reviewers with prior-round
  content (confirmed failure mode).
- Treating a 0-byte review file as "no findings" instead of a dispatch failure.
- Defaulting disagreement resolution to "trust opus" or "trust codex" by identity.

## Cross-links

- `release-train` skill — Phase 2 step 14 invokes this skill as the post-merge /
  pre-release gate on privileged-surface-heavy releases.
- `references/dispatch-commands.md` — exact CLI invocations, sandbox flags, and
  known write/output failure modes per family (codex / claude).
- `references/model-routing-and-drift.md` — the routing policy, the training-data
  eligibility gate, and the tool-version table with the drift check, so sessions
  don't re-derive flags from stale training priors.
- `references/review-prompt-template.md` — the shared open-ended review prompt
  staged for every reviewer in Step 3.

## Super swarm plus architecture

Run this variant only when the user explicitly asks for "super swarm plus
architecture", "super-swarm plus architecture" or "architecture super swarm".
A plain swarm request remains a code and bug review. Select `--architecture`
alongside the chosen `--full` or `--duo` lineup and append the architecture directive
in `references/review-prompt-template.md` to **every** reviewer's shared prompt.

Each reviewer critiques the changed system's architecture and proposes
improvements, simplifications or a rewrite. The synthesis includes a separate
Architecture section with each proposal. Proposals go to the operator for decision; they never automatically
trigger fixes or affect the code verdict or clean-synthesis condition. Reviewer
processes may inspect source and write their assigned review, but never edit
product code.
