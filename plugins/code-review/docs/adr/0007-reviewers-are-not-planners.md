# 0007. Reviewers are not planners; feature suggestions go to the tracker

Status: Accepted

## Context
A reviewer sees one diff, not the roadmap. A fix round adopted swarm-consensus hardening against failures nobody had observed, and a later PR had to strip it out.

## Decision
Triage every finding before acting on it. Fix real defects in the diff. File suggestions that expand scope as tickets in the project's issue tracker tagged `reviewer-suggestion` for the operator, and list them in a FEATURE-SUGGESTION section of the synthesis. A security regression of a guarantee that has already shipped is a defect, not a suggestion.

## Consequences
Fix rounds stay inside the PR's scope. Suggestions survive in the tracker instead of in review comments.
