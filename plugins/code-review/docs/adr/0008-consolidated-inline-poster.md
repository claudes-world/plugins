# 0008. One consolidated inline review per PR round

Status: Accepted

## Context
When every review tier posted its own inline threads, three tiers finding the same bug produced three threads on one line.

## Decision
In swarm mode, tiers return anchored findings and the orchestrator dedupes them and posts one inline review per PR round, with a tier hashtag on each thread. A reviewer dispatched alone posts its own review. Flat per-tier comments remain the fallback and pre-push form.

## Consequences
Anchors must be verified against the head revision before posting. The recipe lives in the `inline-threads` skill.
