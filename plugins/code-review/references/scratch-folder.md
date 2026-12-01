# Review scratch folder

`CODE_REVIEW_SCRATCH_DIR` defaults to `$HOME/.cache/code-review` when unset or
empty. Override it in the environment to use another folder.

Prompts, diffs, metadata, logs, comparison briefs and audit trails go there.
Committed reviews go in the repository's `docs/reviews`. The test audit is no
longer part of this plugin; it lives in `test-audit@claudes-world-core` and
keeps its explicit `out`, `export` and `sealed` arguments.
