# Portable review notes

These operational excerpts carry the guidance formerly referenced through private
memory notes. Personal quotations, session identifiers, private repository details
and incident-specific paths are omitted. The live skills and dispatch reference
take precedence over historical commands and model lineups.

## Full review gate

For privileged, security-sensitive or architectural changes, specialist reviewers
and a cross-family general review complement each other. Specialist approval alone
does not cover every integration bug. Match review depth to the risk and follow the
current super-swarm lineup; old model names are not an execution recipe.

## Exercise judgment

Review findings are suspicions to investigate. The orchestrator decides what to
fix. Prefer the smallest useful solution; hypothetical workflow problems belong
in procedures and hypothetical agent mistakes in prompts. Fix observed defects,
security issues and data-loss risks without speculative machinery.

## Background stdin

Background shell wrappers have lost heredoc-substituted prompt arguments, leaving
Codex waiting on stdin. Stage the prompt and diff as files and pass a short pointer
with stdin closed, or deliberately pipe a prepared file. A successful process exit
does not prove a review was written; check the declared output.

## SDK adapters

Have an orchestrator-level Codex review inspect third-party SDK adapters even when
local reviewers pass them. Verify encoding, actual persistence, transport identity
and delivery semantics against the SDK contract; mocked tests can hide mismatches.

## Worktree git metadata

A worktree's `.git` is a pointer to metadata outside its working directory. A
workspace sandbox may permit source edits but reject staging or commits. Have the
reviewer write its output and return changed paths; the orchestrator commits using
the host's required identity. Adding the worktree root alone does not grant access
to the shared Git object database.

## Dispatch flags

Wrong flags and retired model names can produce empty output with a successful
exit. Compare live CLI versions with the dispatch reference and smoke-test changed
invocations before a batch. A variadic tools flag can consume a trailing prompt;
attach the Claude prompt directly to `-p` before tools options.

## Fixes need review

Fix rounds change the reviewed input and can introduce new defects. Review the
current diff after meaningful fixes and bind the result to its head SHA. A previous
round's clean result does not certify the changed code.

## Triage cloud comments

Read all existing cloud findings before recommending merge. Classify each as fix,
defer or skip after checking current code. An old comment is evidence about its
reviewed revision; do not cycle cloud reviewers merely to reconfirm local fixes.

## Round two verification

A patch contains both removed broken code and added fixes. Read the file at the
current head before claiming an earlier defect remains; removed lines are not the
current implementation.

## Explain architectural intent

Code can be internally consistent while implementing the wrong approved design.
Before merge, explain the actual trigger, behavior and responsibilities in plain
language. Check the explanation against the approved intent, and avoid layering a
second mechanism over an already sufficient design.

## Long-running reviewers

Run long CLI reviewers directly from the orchestrator with explicit process and
output tracking. A wrapper subagent can finish while leaving an orphaned reviewer,
or truncate a deep review at its foreground timeout. Missing or empty outputs are
incomplete reviews. Use short wrappers only when the whole job fits their bound.

## Reviewer disagreement

Do not resolve disagreement by model identity. Verify each claimed mechanism in
the current source or runtime, distinguish deliberate fail-closed behavior from a
bug, and record the adjudication. Model consensus does not replace investigation.

## Shared sandbox folder

Use the configured scratch folder from [scratch-folder.md](scratch-folder.md),
export it to children and include it explicitly in sandbox roots. A review that
must write an artifact needs a writable output location. Check that the output
exists at the requested path; a log claiming a write is insufficient.

## Every reviewer after fixes

Re-run the selected reviewers after meaningful fixes, including reviewers that
were clean before. Their attention can shift and fixes can introduce different
bugs. Keep the same diversity for the changed revision; a trivial comment-only
change can reuse an unchanged-input result.

## Current-head triage

Before dispatching a fix, read the cited code at the current head and check later
commits. Mark already-addressed findings as skip with evidence. Only dispatch fixes
for defects still present; stale comments otherwise cause no-op work or regressions.

## Subscription routing

Use the current routing policy and subscription-backed CLIs. Do not infer vendor
eligibility, model availability or flags from old notes. Keep unavailable or
disallowed vendors out of the review path; never silently substitute a model.
