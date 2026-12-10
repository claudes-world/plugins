# 0016. The plugin copies are the source of truth

Status: Accepted

## Context
The review skills and agents lived as project-local skill and agent copies and drifted from each other.

## Decision
Move them into this plugin. Do not recreate project-level copies.

## Consequences
Edits happen in the plugin repository only.
