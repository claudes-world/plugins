# 0014. New constraints need a requester

Status: Accepted

## Context
A new refusal (validation, required field, limit, state gate) can break an existing path even when no one asked for it.

## Decision
Every PR runs the constraint review. A new constraint that blocks an existing path and lists `asked for by: NONE` is must_fix unless the operator explicitly approves it; degrade or derive the behaviour instead. Show the section to the operator before every merge.

## Consequences
The `## New constraints` section appears verbatim, at the current head, in the review artifact and the merge-ready message.
