# 0002. Gemini and agy are not reviewers

Status: Accepted

## Context
Antigravity (agy) and Gemini ran as a review leg. Their quota ran out mid-review often enough that reviews finished half-complete, which cost more than the extra reviewer added.

## Decision
Remove agy/Gemini from swarm review, super-swarm and the constraint-review tier. Reserve Antigravity/Gemini Flash for fast parsing tasks such as the heteronym pass. The constraint tier never falls back to agy. The cloud Gemini Code Assist GitHub App is a separate reviewer and is unaffected.

## Consequences
The local swarm has three tiers (Claude subagent, Codex, Sonnet headless). The `#gemini-flash` and `#gemini-pro` tier hashtags are retired. Review skills need no agy quota-wait handling.
