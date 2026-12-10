# Routing policy and tool-version checks

## Routing policy ([subscription routing](../../../references/review-notes.md#subscription-routing))

- **Gemini is a swarm-review and super-swarm leg** (restored per Liam 22030),
  run through `agy` on the newest Gemini Neon model. The constraint-review tier
  stays on Codex. On quota exhaustion continue without the Gemini leg and note it;
  never wait for a reset, never pay.
- Spread review spend onto flat-rate subscriptions other than Anthropic Max (Codex
  runs on the OpenAI/ChatGPT sub) instead of burning the Anthropic Max weekly quota,
  which drains disproportionately 8am–2pm ET.

## HARD GATE — training-data eligibility

**Before adding ANY new reviewer vendor, check whether that provider trains on
API inputs. If it does, it does not get added — full stop.**

A reviewer's prompt *is* the source code. This skill mandates reading whole
files at HEAD, not just diff lines, so a review dispatched to a training-tier
endpoint ships the codebase into that vendor's training corpus, permanently,
on every privileged run. That is a different question from cost, latency, or
review quality, and it is not the dispatching agent's call to make.

Keep private repository content out of vendor training data unless its owner has approved that use.
Example: an operator who has not open-sourced the repo rejects a cheap reviewer
vendor that is good at finding bugs, because its tier trains on prompts.

Currently EXCLUDED on these grounds:

| Vendor | Why excluded | Revisit when |
|---|---|---|
| **Meta Muse Spark 1.2** | Account is on the **contributor tier**, which is cheap *because* Meta trains on prompts + completions. (Reviewer quality was tested and is genuinely good — 3 real bugs found on a seeded function. Exclusion is purely about data.) | Account moves to standard tier, **or** the repo is open-sourced (then only on open-sourced paths) |
| **DeepSeek v4-flash / v4-pro** | Training on inputs is the **default unless opted out**; data stored/processed in the PRC; disk context-caching on by default. Also 58s / 6.4k tokens for one small function. | A verified account-level training opt-out, **or** open-source, **and** an explicit jurisdiction decision from the operator |

If the repo is open-sourced later, these become eligible **only for the paths
that are actually public** — a private module in a public repo is still private.

Checklist for the next vendor someone is excited about:
1. Read the provider's API terms — not the consumer product's terms; they differ.
2. Distinguish *tier* (Meta: cheap tier trains) from *default* (DeepSeek: trains
   unless you opt out). Both are disqualifying until changed.
3. Check retention and caching, not just training — a prompt cached to disk in
   another jurisdiction is still a copy of the codebase.
4. If you cannot find authoritative terms, assume it trains and escalate. Say so
   plainly rather than guessing; secondary reporting is not verification.
5. Escalate to the operator with the tradeoff. Never wire it in and mention it after.

## Tool versions: what to use and what not to use

| Tool | Last version checked on the box | Use | Do not use |
|---|---|---|---|
| `codex` | `codex --version` → **0.142.5** (model-name rules verified on 0.128.0; `gpt-6.1-sol` smoke-tested on 0.159.2) | The naming rule verified on 0.128.0: bare version strings such as `gpt-5.5`/`gpt-5.4`, no `-codex`/`-pro` suffix. They are unverified against 0.142.5 but kept, because the naming grammar is unlikely to have inverted. Smoke-test a model name before its first live dispatch. Current per-model status is in `dispatch-commands.md`. | `-codex` / `-pro` suffixed names. |
| `gemini` (free-tier CLI) | **Binary does not exist on this box.** The free-tier CLI is permanently dead (`IneligibleTierError`). | Nothing. `agy` is the sole Gemini path. | Its flags (`--prompt-file`, `--include-directories`), including from the stale `phase-super-swarm` worktree skill. Do not resurrect them. |
| `agy` | `agy --version` → **1.1.0**, matching the routing memory. | Gemini review leg and fast parsing tasks (see routing policy and `dispatch-commands.md#gemini-through-agy`). | The constraint-review tier; sub-agent fan-out. |

## How to check for drift

The biggest documented failure class in super-swarm runs is silent
0-byte/hallucinated output from a wrong flag or a model name that used to be valid
and quietly stopped being accepted. [dispatch flags](../../../references/review-notes.md#dispatch-flags)
records three such bugs.

1. When you run a live version check (`<tool> --version`), compare the result
   with the "Last version checked" column.
2. On a version change, smoke-test each model name before its first live dispatch
   (`codex exec -m <name> "2+2"`).
3. When a live check differs from what is written here, update the table row: record
   the new version and keep the previously verified version in the same row. Do not
   just overwrite it.
