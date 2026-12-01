# 0005. Claude Opus and Sonnet headless reviewers

Status: Accepted

## Context
codex 5.3 stopped working on the ChatGPT account, leaving an empty super-swarm slot. The local swarm's subagent tier runs the session model (usually Opus), so it shares one base model's blind spots.

## Decision
A headless Claude Opus reviewer takes the dropped codex 5.3 slot. Claude Sonnet 5 headless joins as a distinct base model: the seventh super-swarm model and the third local-swarm tier.

## Consequences
Both run on the flat-rate Claude seat. The swarm covers more than one Claude base model.
