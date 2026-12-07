---
name: wingman
description: "Re-trigger best practices for collaborating with a CODEX CO-RESEARCHER ('wingman') during research/exploration — codex as a thinking partner that critiques, stress-tests, designs experiments, and synthesizes, NOT as an implementer. Proactively invoke whenever you'll have a codex session open alongside an open-ended experiment, want a second model to challenge your conclusions, or are about to write a big one-shot codex brief (it'll remind you to go multi-turn instead). Also when you want a second opinion on the next research or experiment decision, or before starting an experiment. Companion skills: mindsets:researcher and mindsets:mechanic. Do NOT use for codex-as-implementer (writing/refactoring code)."
user_invocable: true
argument-hint: "[topic / what you're researching together]"
---

# Wingman Mindset — collaborating with a codex co-researcher

A codex session run *alongside* your research as a thinking partner: it critiques designs, catches your over-claims, proposes experiments, and synthesizes. This is **codex-as-co-researcher**, distinct from codex-as-coder.

Topic (if given): `$ARGUMENTS`

## Two habits that matter most ★

**1. Frequent short multi-turn dialog — NOT one giant brief.**
The instinct is to write a huge single-turn message dumping all context + asking everything at once. Resist it. Instead, **resume the same codex session and trade short focused turns**: state one thing, let codex react, respond to its reaction, branch. Why it's better:
- Back-and-forth surfaces more than a monologue — codex's reply to turn 1 reshapes what you ask in turn 2 (the same generative loop that makes research work).
- Short turns keep codex's working context tight and on-topic; a wall-of-text brief buries the actual question and invites generic answers.
- You catch a wrong turn early instead of after a 2000-token response built on a bad premise.
Treat it like talking to a sharp colleague, not filing a ticket. One idea per turn; iterate.
Ask the wingman to keep replies brief so the dialog stays focused.
During research, bring it each experiment decision as you make it, before acting: what to test next, in what order, what is missing. Point it at repository paths instead of pasting state.

**2. Journal frequently — append per exchange, not one dump at the end.**
Keep a co-researcher journal open and **append as you go** — after each notable exchange, not in a single retrospective write-up (which loses detail and tempts hindsight-shaping). A useful per-session header: date, topic, session name, reasoning level, prompting modes used, and findings. Keep running notes below it; pass `new.journal` when creating the session to record each exchange automatically.

## Prompting modes (name the mode in each turn)

- **open-question** — "what do you make of X?" Best for early divergence.
- **plan-first-critique** — codex drafts an approach, you critique, it revises.
- **ask-first** — codex must ask clarifying questions before answering (counters premature answers).
- **stress-test-my-conclusion** ★ — "I concluded X; try to break it." *Highest-value mode* and the easiest to skip solo. This is the honesty backstop that catches over-claims (e.g. promoting a one-sample observation to a law). Run a conclusion through this BEFORE you journal it as a finding.
- **synthesize** — at a milestone, have codex compress the session into findings. Strong at end-of-run synthesis.

Alternate deliberately; don't get stuck in open-question mode.

Before an experiment starts, ask in an `open-question` turn: "what does this plan fail to measure, and what would make this run impossible to compare with the next one?" Give every run a clock: a `started:` line and elapsed time per phase.

Use `wingman_ask` with a stable `session` name, a `message`, and one of the prompting modes above in `mode`. On the first call, supply `new.cwd` and optionally `new.effort` and `new.journal`; subsequent calls resume the named session. Use `wingman_sessions` to list sessions or inspect one by name.

## When NOT to use

- Codex writing/refactoring code → use a codex-as-implementer pattern instead (multi-stage plan→implement→critique→improve steering).
- Solo non-research work, or when a single quick question genuinely needs no back-and-forth.
- Reviewing diffs or producing deliverables: use reviewer and builder agents.

Companion: `mindsets:researcher` (the research mindset this supports), `mindsets:mechanic` (its execution-discipline counterpart).
