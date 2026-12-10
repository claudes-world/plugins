# 0013. Plain-language runtime summary before merge

Status: Accepted

## Context
A PR cleared six super-swarm rounds and still introduced core behaviour nobody had approved. Reviewers check the code against itself, not against the intended architecture.

## Decision
Before merging or announcing "ready to merge", write a short summary of what the merged code does at runtime (trigger, behaviour, reversibility, intent) and send it to the operator.

## Consequences
Architectural drift gets a human check that swarm review cannot provide.
