# super-swarm dispatch commands — exact invocations per family

All verbatim from validated memories, cross-checked against live binaries
(`codex --version` → `codex-cli 0.142.5`). Do not invent flags. Every failure mode below was
reproduced at least once in this project's history; the fix beside it is the
validated one, not a guess.

**Gemini/agy is not a family in this lineup.** Keep it out of every review path,
swarm-review and super-swarm alike: running out of Antigravity quota mid-review
produced half-completed reviews. Reserve Antigravity/Gemini Flash for fast parsing
tasks (e.g., the heteronym pass). It is never dispatched here, so this file has no
429/quota-wait handling for it.

## Family 1 — Codex (own CLI, direct)

**Sandbox recipe (current; use it instead of the older
`--sandbox read-only --skip-git-repo-check` pattern below):**

```bash
mkdir -p "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/swarm-pr${PR_NUM}-logs "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/reviews
timeout --signal=TERM --kill-after=10s 2400 codex exec -s workspace-write -c approval_policy=never \
    --add-dir "$PWD" --add-dir "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}" --add-dir "$PWD/.git" \
    -C "$PWD" \
    "Read ${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}/swarm-prompt-${PR_NUM}.txt for the review brief, then read ${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}/swarm-diff-${PR_NUM}.txt for the diff. Write your full review to ${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}/reviews/pr${PR_NUM}-codereview-codex-<model>.md per the format in the brief. Use parallel tool calls aggressively. Be terse." \
    -m <model> \
  </dev/null > "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/swarm-pr${PR_NUM}-logs/codex-<model>.log \
  2> "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/swarm-pr${PR_NUM}-logs/codex-<model>.err
```

- `-s workspace-write` + `--add-dir` is the ONLY combination that lets codex both
  read the repo/scratch files AND write the review file directly, avoiding the
  stdout-harvest dance. `--sandbox read-only` (the older pattern) blocks the write —
  codex dumps the review to stdout instead (recoverable, see Harvest below, but
  avoid needing to).
- `-C "$PWD"` matters if the repo is a **worktree**: a worktree's `.git` is a file
  pointing at `<main-repo>/.git/worktrees/<name>/`, which is outside codex's default
  writable roots. For a *review* dispatch (no commit needed) this mostly doesn't
  bite, but if a fix-round dispatch needs `git commit`, do NOT let codex commit —
  have it write files + list paths, then the orchestrator commits (Pattern B,
  [worktree git metadata](../../../references/review-notes.md#worktree-git-metadata)). Codex's own git-object DB writes land
  outside the worktree's real gitdir even with `--add-dir`.
- Needs network (e.g. `gh` calls inside the review)? Use
  `-c sandbox_workspace_write.network_access=true` at dispatch — `workspace-write`
  blocks outbound network by default (DNS resolution fails silently as a connect
  error, not an auth error) and **codex's sandbox mode is sticky across `resume`** —
  set it right the first time.

**⚠️ `--skip-git-repo-check` is NOT a codex flag** — it's a `pnpm` flag that keeps
getting copy-pasted into codex invocations by subagents. Codex 0.128 silently
ignored it; behavior on 0.142.5 unverified — don't pass it either way.

**Model names (verified against codex 0.128.0; codex has since moved 0.128.0 →
0.142.5; re-verify before first live dispatch on a new codex version, e.g.
`codex exec -m <name> "2+2"` as a 1-token smoke test):**
- ✅ `gpt-5.5` — bare version string, no suffix.
- ❌ `gpt-5.4` — **not available on this ChatGPT account**. Do not dispatch it;
  drop it from the lineup rather than retrying.
- ✅ `gpt-5.6-sol`, `gpt-5.6-terra` — the 5.6 generation ships as two named variants; both passed a live smoke test (`codex exec -m gpt-5.6-sol "..."` answered). Note the 5.6 names DO carry a suffix, unlike 5.4/5.5.
- ✅ `gpt-6.1-sol`, `gpt-6-astra` — GPT-6 variants. `gpt-6.1-sol` passed a live smoke
  test on codex-cli 0.159.2 from an isolated scratch folder
  (`codex exec --skip-git-repo-check -m gpt-6.1-sol "reply with the single word ok" </dev/null` → `ok`).
- ❌ `gpt-6-sol` — retired; use `gpt-6.1-sol`.
- ❌ `gpt-5.5-codex` / `gpt-5.4-codex` — rejected, auth error (ChatGPT-account auth).
- ❌ `gpt-5.5-pro` — different product, rejected.
**Codex review tiers — this file is the lineup authority.** The orchestrator chooses the tier by diff size and risk. Each model is a
separate reviewer: one dispatch of the invocation above per model, each writing its
own `codereview-codex-<model>.md`.

| Tier | Codex reviewers |
|---|---|
| Small | `gpt-6.1-sol` |
| Medium | `gpt-5.6-sol` + `gpt-6.1-sol` |
| Heavy / risky, and every full super-swarm | `gpt-6-astra` + `gpt-5.6-sol` + `gpt-6.1-sol` |

`gpt-5.5` and `gpt-5.6-terra` are no longer in any review tier. Always pass `-m`;
the host config default (`gpt-6.1-sol`) must not stand in for a named reviewer.

**Harvest from stdout if `--sandbox read-only` was used anyway (or codex still
declines the write):**

```bash
awk '/^```(md|markdown)$/{f=1;next} /^```$/{f=0} f' \
  "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/swarm-pr${PR_NUM}-logs/codex-<model>.log \
  > "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/reviews/pr${PR_NUM}-codereview-codex-<model>.md
```

(Match the code-fence, not an older header/`tokens used` range — codex's exact
chrome format has changed at least once already.)

## Family 2 — direct `claude -p` (Sonnet / Opus)

Every full or duo cross-family lineup includes at least one Claude reviewer beside
the selected Codex reviewers. Use the user's authorized subscription. Additional
Claude models are optional; the mandatory Claude family cannot be dropped to save
quota. If it is unavailable, report incomplete coverage rather than CLEAN.

**Current recipe. Do not use `--allow-dangerously-skip-permissions`: it does NOT
activate a permission bypass on this box, it only adds a mode to the interactive
cycle.**

**The prompt must attach directly to `-p`, before `--allowedTools` —
`--allowedTools` is variadic and swallows a
trailing positional prompt, silently turning the review into a no-op dispatch
with no instructions at all.**

```bash
mkdir -p "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/swarm-pr${PR_NUM}-logs "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/reviews
timeout --signal=TERM --kill-after=10s 2400 claude -p "Read ${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}/swarm-prompt-${PR_NUM}.txt for the review brief, then read ${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}/swarm-diff-${PR_NUM}.txt for the diff. Write your full review to ${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}/reviews/pr${PR_NUM}-codereview-claude-<model>.md per the format in the brief. Use parallel tool calls and the Task tool aggressively. Be terse." \
    --model <model> --permission-mode dontAsk \
    --add-dir "$PWD" --add-dir "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}" \
    --allowedTools "Bash(git:*),Write,Read" \
  </dev/null > "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/swarm-pr${PR_NUM}-logs/claude-<model>.log \
  2> "${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"/swarm-pr${PR_NUM}-logs/claude-<model>.err
```

- `<model>` — use whatever the fleet's current non-Opus default is (Sonnet 5, per
  this session) for the cheapest useful cross-check, or an Opus model id if quota
  allows and the extra depth is worth it.
- **Never use `--bare`** — it skips the OAuth keychain, producing "Not logged in."
- Opus via `claude -p` has been seen ending with "Please approve the Write tool..."
  instead of writing the file (Opus 4.6 was more cautious than 4.7 about
  auto-approving Write even under skip-permissions flags). If that recurs under the
  `dontAsk` recipe above, harvest from the log the same way as codex (match the
  review's own header/fence, not a hardcoded string — codex's fence format doesn't
  necessarily match Claude's).

## General dispatch hygiene (all families)

- **`fork_turns` on every `spawn_agent` dispatch.** When calling `spawn_agent`, set
  `fork_turns: "none"` and hand the child a written handoff (brief file path plus the
  exact task). Omitted `fork_turns` means "all": the child re-sends the whole parent
  context, uncached, on every turn. Fork only when you literally want two parallel tasks
  that each need the current context.
- **All dispatches in ONE orchestrator message**, each `Bash` call with
  `run_in_background: true`. Sequential dispatch wastes 30+ minutes of wall clock
  for nothing.
- **Never wrap any of these CLIs in a subagent wrapper for the dispatch itself** —
  a `Monitor`/subagent wrapper around a long-running codex/claude call has
  been observed abandoning mid-dispatch. Dispatch directly via `Bash`
  `run_in_background: true` from the orchestrating session.
- **Always pipe stderr to a `.err` file.** Dead reviewers need forensics; don't rely
  on a CLI's own error surfacing.
- **`wc -c` every output file before treating it as a review** — see SKILL.md Step 5.

## Batch deadline

The orchestrator tracks the complete batch, including retries, with a 2700-second
(45-minute) overall deadline. A direct reviewer has at most 2400 seconds (40 minutes).
Terminate unfinished process groups and mark those legs failed when either bound
expires. Short subagent wrappers keep their stricter 600-second bound. A timed-out
or missing required leg produces a partial synthesis and blocks a CLEAN verdict.

Raw outputs must be unique to the current run. Record process completion and exit
status, then verify the assigned output before copying it into `docs/reviews`.
A nonempty file already committed at the PR head is never a dispatch result.
