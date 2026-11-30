# 0006. Preserve the selected review coverage

Status: Accepted

## Context
A reduced review must not be reported as a completed full review.

## Decision
Select full or duo coverage according to the canonical super-swarm risk gate.
Run every selected reviewer. Incomplete required coverage is a partial synthesis,
not CLEAN. Repository-specific release requirements remain repository policy.

## Consequences
The super-swarm workflow is the single source for lineup and dispatch rules.
