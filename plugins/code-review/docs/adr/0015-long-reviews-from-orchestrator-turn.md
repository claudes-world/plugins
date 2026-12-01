# 0015. Long review dispatches run from the orchestrator's own turn

Status: Accepted

## Context
Subagent wrappers stop waiting on dispatches longer than about 600 seconds and still report "completed". Deep release reviewers have run for 727 and 827 seconds, so the truncation was silent.

## Decision
Dispatch deep and dev-to-main release reviews from the orchestrator's own turn with background execution. Use the super-swarm wrapper agent only for short phase reviews.

## Consequences
The wrapper is unsuitable for the release gate. Codex timeouts have floors by diff size (180, 300, 600, 900 seconds; 900 for plan reviews).
