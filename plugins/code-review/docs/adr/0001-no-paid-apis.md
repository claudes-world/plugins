# 0001. No metered APIs

Status: Accepted

## Context
Per-call APIs (image generation, TTS, transcription, search, cloud compute) bill per use and create spend nobody tracks. The plugin does not authorize new metered spending.

## Decision
Nothing on the host calls a metered API unless the operator approves that single use. When it is unclear whether an API bills, stop and ask the operator in the current conversation.

## Consequences
Reviewer and tool choices are limited to flat-rate subscriptions and local CLIs. Every skill carries the rule as a banner.
