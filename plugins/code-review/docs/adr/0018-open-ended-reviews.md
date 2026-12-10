# 0018. Open-ended reviewer prompts, no time or sub-agent limits

Status: Accepted. Applies to swarm-review and super-swarm reviewers. The constraint-review tier is unchanged.

## Context
Reviewer prompts carried checklists, a required output format and verdict line, a 40-minute per-reviewer and 45-minute batch deadline, and an instruction not to spawn sub-agents. The owner asked for the opposite: reviewers may use whatever they want, including sub-agents; a reviewer prompt is just "review this pull request"; no time limits; let them do their thing.

## Decision
Every swarm and super-swarm reviewer gets the same prompt: `Review this pull request: <PR url>`, plus where the diff and source are when its sandbox cannot reach GitHub. No checklist, required format, verdict line, time limit or sub-agent limit. Direct Claude reviewers get the Agent tool. A reviewer that fails or runs out of quota is dropped; the swarm continues with the others, never waits for a reset and never pays.

## Consequences
Reviews run in the background from the orchestrator's own turn until each reviewer exits. The synthesis normalizes findings from free-form reviews.
