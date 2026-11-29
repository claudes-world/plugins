# changelog

One skill, `changelog-entry`, for writing changelogs and release notes that a person reads. Each bullet opens with a bold present-tense sentence that says what the reader now sees or gets, followed only by the numbers and pointers they need, and ends with its pull-request numbers. Every claim is checked against the pull request's diff before it is written.

The skill loads whenever an agent edits a `CHANGELOG.md`, stamps a release section, or writes GitHub release text. Its rules live in `skills/changelog-entry/references/`:

- `changelog-format.md` is the standard: release shape, bullet rules, words that never appear, anti-patterns and a worked example from real release notes.
- `changelog-reference-example.md` shows two claims that failed a check against their pull requests, and how a large group of pull requests splits into bullets.

## Standalone use and license

This directory is an independent plugin root. Enable it in your plugin host; no MCP server, executable or provider account is required.
Owned code and content are MIT licensed; third-party terms remain in
`THIRD_PARTY_NOTICES.md`. Provider requirements are declared in `providers.json`.

Validate the installed skill entrypoint and its local references with `python3 test_package.py`.
