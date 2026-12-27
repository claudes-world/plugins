# 0003. Codex review tiers by diff size and risk

Status: Superseded by 0019

## Context
One Codex model per review under-covered risky diffs and over-spent on small ones. The Codex CLI default model later moved to gpt-6.1-sol, and gpt-6-sol was retired.

## Decision
The orchestrator picks the Codex tier from diff size and risk:
- small: gpt-6.1-sol
- medium: gpt-5.6-sol + gpt-6.1-sol
- heavy or risky, and every full super-swarm: gpt-6.3-astra + gpt-6.2-sol + gpt-5.6-sol, each a separate reviewer.

Every Codex row pins `-m`; an unpinned run inherits the config default and duplicates the gpt-6.1-sol reviewer. The constraint review is a separate mandatory tier and always runs gpt-6.1-sol on Codex, whatever the size tier.

## Consequences
One wrapper call and one audit file per model. gpt-6-sol is retired; use gpt-6.1-sol in its place. gpt-5.4 fails on the account; drop it from the lineup rather than retrying.
