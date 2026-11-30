# 0010. Reviewers read staged files, not stdin

Status: Accepted

## Context
Large stdin payloads (over about 50 KB) made codex echo the prompt and exit 0 with no review, and made background `claude -p` runs write 0-byte logs. Heredoc prompt arguments under background shells hung codex on stdin. Codex reviewers also read stale review files from earlier rounds instead of the current diff.

## Decision
Stage the prompt and diff as files under `${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}`, pass a short prompt that names the paths, and keep stdin at `/dev/null` unless the recipe pipes a file deliberately. Delete stale `docs/reviews/pr<N>-*` files and swarm scratch once per round, before staging inputs and dispatching the reviewer batch.

## Consequences
All dispatch examples use file paths. Reviews from different rounds cannot mix.
