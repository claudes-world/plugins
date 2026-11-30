# 0009. Reviewer vendors must not train on prompts

Status: Accepted

## Context
Reviewer prompts contain whole source files. Some vendor tiers train on API inputs by default.

## Decision
Do not route reviews to a vendor or tier that trains on inputs, at least until the code is open-sourced. Review quality and price do not override this. The dispatching agent escalates any new vendor to the operator with the trade-off before wiring it in.

## Consequences
Meta Muse Spark 1.2 is excluded until the account moves off the contributor tier or the repo is open-sourced. DeepSeek v4 is excluded until there is a verified account-level training opt-out or the repo is open-sourced, and in either case the operator has also made an explicit jurisdiction decision. After open-sourcing, excluded vendors may review only the paths that are actually public.
