# Changelog reference example: v0.19.0

## What this file is for

The v0.19.0 release notes of the product quoted in `changelog-format.md` followed the earlier title rule: a 2-to-7-word heading, never a sentence. That rule is replaced. `changelog-format.md` now asks for a bold present-tense sentence that states what the reader sees or gets, in the style of the v0.31.0 release notes. Keep this file for its split examples and for the two claims that failed a check against their pull requests.

## Rejected bold texts from v0.19.0

Round 0 pitched slogans and mechanism names. They are still rejected. Several round 1 sentences that were rejected then as "not a heading" are now the right shape, because each states a fact the reader can check.

- **Attachments ride the envelope.** Rejected: a coined verb and a mechanism name. The round 1 sentence is now the right shape: **Files that agents send now arrive in Telegram as proper attachments.** The bullet also needs the inbound half (HEIC, HEIF and AVIF photos are kept instead of deleted), so under the one-change rule that half is a second bullet.
- **Voice notes read as one transcript.** Rejected: a slogan. The round 1 sentence is now the right shape: **Every voice note is followed by a text message with a title, the transcript and tappable links.**
- **Messages look right again.** Rejected: a slogan that names neither what the reader sees nor what changed.
- **The Mini App degrades, never blanks.** Rejected: a slogan. The checkable fact is: **The Mini App no longer goes to a white screen or stops responding when something fails.**
- **Creating a Telegram bot finishes in one pass, and login codes arrive as text you can copy.** Rejected because it carries two changes. Under the one-change rule it is two bullets: **Creating a Telegram bot finishes in one pass.** and **Login codes arrive as text you can copy.**

## Two accepted bullets, copied verbatim

Use these as the model for title-plus-body. Both are quoted exactly from the v0.19.0 release notes.

> - **Better attachment handling in Telegram.** Files now travel correctly in both directions. Files that agents send arrive in Telegram as proper attachments: the agent lists the file in an attachments field on the message, instead of typing a file path into the message text. Photos that people send in HEIC, HEIF or AVIF format, the iPhone default, used to be deleted during download because the file type was not recognised. They are now kept, and the control plane converts them to JPEG before the agent reads them. A file of an unrecognised type is delivered instead of deleted. Claude, Codex and Grok lanes all save incoming files with the same attachment code. It keeps saved files inside the lane's workspace, shortens file names that are too long to save, and gives a file without an extension the right one, such as `.jpg`. #664 #663 #632

> - **Easier managed Telegram bot creation.** Creating a Telegram bot through WorldOS finishes in one pass. The bot is registered exactly once, and an interrupted setup resumes where it stopped. One pass then sets the bot's name, description, photo, commands, group and channel rights and Mini App menu button, reads each setting back from Telegram to confirm it, and names any setting that failed. A checklist covers the remaining settings that only BotFather can change. #683 #692 #655

These bodies show the level of detail a reader can check. Their bold titles follow the old heading rule; a bullet written now opens with a present-tense fact instead.

## When a group has to split

**The 13-PR signing group became three bullets, not one.** A single "messages are
signed" title cannot cover both the signing mechanism and the delivery-tracking changes
that rode with it, so the release splits them by what a reader needs to check:

- **Messages are signed and validated by the system.** covers the signature itself: #578 #570 #564 #571 #574 #577 #581 #582 (8 PRs).
- **Improved message delivery and receipt tracking.** covers the custody and receipt changes that use the same signing work: #580 #579 #566 (3 PRs).
- **Better hook-based messaging and sender labels.** carries the sender-identity attribute rename that the signing work also touched: #583 #584 (2 PRs).

Eight plus three plus two is the full 13. None of the three titles claims to cover the
other two groups' PRs.

**The bot-creation group lost its login-code item to its own bullet.** #651, the
device-login-code fix, rode in the same round-1 draft sentence as bot creation. It does
not belong under **Easier managed Telegram bot creation.** because that title's
implication, "creation finishes in one pass," says nothing checkable about a returning
user logging in on a new host. It has its own reader, its own PR, and its own title:
**Easier first-time login on a new host.** (#651).

## Why every claim gets checked against the PR body

Two claims did not survive a check against their PR bodies during this release's
rewrite. Keep them as the reason every claim is checked against the diff.

- A draft said long replies are **"sent as a file."** The PR (#665) shows the real
  behavior: only a reply over the 1 MiB output limit spills to a file, the message
  itself still carries the first 4000 and last 2000 characters plus the file's path,
  and a reply under 1 MiB is unchanged. "Sent as a file" would have told an operator
  something false about the common case.
- A draft said **"agents can check"** message signatures. The PR bodies (#578, #582)
  show a hook validates the signature and warns the agent only when it is missing,
  invalid or malformed. The agent does nothing and is never told the check exists.
  "Agents can check" reverses who does the work.

Neither error was a typo. Both came from writing what the change sounded like it should
do instead of what its PR said it does. Check every claim against the pull request's diff before
publishing, not just the ones that look surprising.

## Pre-publish checklist

The checklist is in `changelog-format.md` under "Before publishing".
