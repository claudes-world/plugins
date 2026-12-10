# 0011. One configurable review scratch folder

Status: Accepted (updated for portable installation)

## Context
Reviewers need one writable location for shared inputs, logs and audit trails.
A hardcoded private checkout path prevents portable installation.

## Decision
Use `CODE_REVIEW_SCRATCH_DIR`, defaulting to `$HOME/.cache/code-review`.
Recipes use `"${CODE_REVIEW_SCRATCH_DIR:-$HOME/.cache/code-review}"` inline,
create the subfolder they write with `mkdir -p`, and pass the same expression
to reviewer CLIs with `--add-dir` wherever scratch access is needed.
The setting can be overridden in the environment.

## Consequences
Existing users can override the folder with their previous path. A new default
does not move or delete existing audit trails. See
[scratch-folder.md](../../references/scratch-folder.md) for its contents.
