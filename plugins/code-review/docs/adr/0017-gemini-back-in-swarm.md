# 0017. Gemini is back as a swarm and super-swarm leg

Status: Accepted. Supersedes the swarm and super-swarm part of 0002.

## Context
0002 removed agy/Gemini from reviews because quota ran out mid-review. The owner asked for Gemini to be restored to the swarm-review and super-swarm lineups.

## Decision
Gemini runs as one reviewer through `agy`, on the newest Gemini Neon model. When quota runs out mid-swarm, the swarm continues without that leg and notes it; it never waits for a reset and never pays. The constraint-review tier stays on Codex. Cursor stays out (0004).

## Consequences
Gemini is optional, not a required family, so a missing leg is a note and not an incident.
