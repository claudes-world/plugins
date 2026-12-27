# 0019. Codex reviewers use the latest Sol and Astra

Status: Accepted. Supersedes 0003.

## Context
0003 fixed a model number in every Codex tier. Each new Codex release left the numbers behind in many files. The owner asked for the latest Sol and the latest Astra, plus gpt-5.6-sol, which is chosen specifically for code reviews. The Codex CLI does not accept a model name without a number.

## Decision
The orchestrator still picks the Codex tier from diff size and risk:
- small: latest Sol
- medium: gpt-5.6-sol + latest Sol
- heavy or risky, and every full super-swarm: latest Astra + latest Sol + gpt-5.6-sol, each a separate reviewer.

The constraint review is a separate mandatory tier and always runs the latest Sol on Codex, whatever the size tier.

`scripts/latest-codex-model` prints the latest Sol or Astra from `codex debug models`, comparing versions as numbers. Every Codex reviewer passes that name with `-m`. When the list cannot be read, the reviewer runs without `-m` and the review records it. gpt-5.6-sol is the only fixed model name.

## Consequences
A new Sol or Astra joins the reviews without an edit. One wrapper call and one audit file per model. A reviewer that runs without `-m` uses the Codex config default, which can be the same model as another reviewer.
