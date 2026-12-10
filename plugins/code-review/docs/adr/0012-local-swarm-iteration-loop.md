# 0012. Iterate on the local swarm; cloud reviewers run once

Status: Accepted

## Context
Cloud reviewers (Copilot, Gemini Code Assist) have monthly quotas. Cycling them on every fix round used a quarter of the monthly Copilot quota in one day.

## Decision
Iterate with the local swarm until it is clean. Run cloud reviewers as a single final pass, at most two cloud rounds per PR unless there are security findings, and never cycle them only to re-confirm. Super-swarm runs once as the final gate, not per fix round; rerun the full super-swarm after a fix round only when the round fixed at least one HIGH finding, touched a broad surface, or introduced new logic.

## Consequences
`gh-pr-cycle` is used sparingly. The pr-round-fix agent never cycles cloud reviewers.
