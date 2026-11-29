# Changelog format

This standard is the authority for your project's changelog and release notes. The examples are quoted from the v0.31.0 and v0.31.1 release notes of one product, which are the model for the bullet style.

## Purpose

Release notes are writing a person actually reads. They tell the reader what is different when they open the product, in the words they already use for it. This register is the default for all human-facing writing, including status notes and reports, not only changelogs.

## Release shape

- A release opens with its version heading. A patch release then opens with one plain line saying what it carries, for example: "v0.31.1 carries every change in v0.31.0 plus the fixes below. v0.31.0 was tagged but never deployed."
- Sections are product areas the reader knows, for example "Keep alive for Claude lanes", "Mini App", "Voice", "Lanes and host", "Reviews" and "Tests". A section is never a pull request, and never a change type such as "Fixes", "Features", "UX" or "Tooling".
- A large new feature can have its own section, named for the feature as the reader meets it.
- When an operator must do something to deploy the release, a final "Operational notes" section says what to do, one action per bullet.
- Keep a release under approximately 60 lines.

## Bullets

- **The bullet opens with a bold sentence that states, as a present-tense fact, what the reader now sees or gets.** For example: **The "lanes need attention" bar clears by itself.** The sentence names the thing first, then what it does. Often the bold sentence is the whole bullet.
- **Anything after the bold sentence adds only what the reader needs to use or trust the change.** That is, for example, the exact numbers (53 minutes; every 2 seconds for up to 2 minutes; 750,000 characters; 8 GB), where to find it (the three-dot menu, the command drawer), and what it replaces ("instead of a blank page", "(was 250,000)"). It can also say when the change does not apply and what a new lane starts with, as the keep alive bullet below does.
- **Product and domain names are written exactly as the reader meets them:** Claude Code, the Mini App, lane, Settings, `/model`. Commands, settings, units and file names are in code formatting.
- **One change per bullet.** Strongly related pull requests are grouped into a single bullet when that makes sense; grouping is encouraged. A pull request that makes two changes the reader would notice separately gets two bullets.
- **A general word covers every variant it names.** If your product supports several variants of a thing, such as several agent harnesses, a change that applies to only one of them names it, as in **Codex's Astra reviewer moves to gpt-6.2-astra.**
- **End every bullet with its pull-request number or numbers as plain `#NNN` tokens** so GitHub links them.

## Never in the text

- Commit hashes, branch names, people, or the dates the work was done.
- Process words such as gate, review round, fix round, swarm or executor, and plan codes.
- Hedges, slogans, coined verbs and metaphors. Use the precise term for what changed.
- Internal mechanism names in the bold sentence, such as custody, offer, start window, envelope, namespace or hook. If a mechanism name matters to the reader, it goes after the bold sentence, in code formatting.
- An em dash in the bold sentence.

## Accuracy

- Every claim is checked against the pull request's diff before it is written, not against its title or description alone.
- If the writer cannot say what a pull request changes for the reader, they read the diff until they can.
- Accuracy beats style. A plain sentence that is true replaces an elegant one that is not.

## Formatting

- One bullet per line in the markdown source. No hard wraps in any bullet or paragraph.
- No tables. Some markdown viewers render none.

## Anti-patterns

These bold texts were rejected in earlier releases. Each still breaks a rule above.

- **Single-offer channel delivery with start-window re-offers.** Rejected because it names the mechanism, and a reader cannot tell what got better.
- **Attachments ride the envelope.** Rejected because "ride" is a coined verb and "envelope" is a mechanism name. The checkable fact is: **Files that agents send arrive in Telegram as proper attachments.**
- **Voice notes read as one transcript.** Rejected as a slogan. The checkable fact is: **Every voice note is followed by a text message with a title, the transcript and tappable links.**
- **Messages look right again.** Rejected as a slogan. It names neither what the reader sees nor what changed.
- **The Mini App degrades, never blanks.** Rejected as a slogan. The checkable fact is: **The Mini App no longer goes to a white screen or stops responding when something fails.**
- **Rich message formatting now reaches Telegram through both current and legacy bridge schemas.** Rejected because "bridge schemas" are internal mechanisms. The reader sees links, emphasis and structured replies in Telegram.
- **Marketplace versions were bumped for every changed plugin.** Rejected because it describes the work, not what the reader gets. The reader gets plugin updates that reach their agents.

## Example: v0.31.0 excerpt

These bullets are quoted from the v0.31.0 release notes. They are shown without their `#NNN` tokens.

```
# WorldOS v0.31.0

## Keep alive for Claude lanes

- **Keep alive is a switch in each Claude lane's three-dot menu.** When it is on and the lane has been idle for 53 minutes, the lane gets a short tick that keeps its context cache warm, so it does not auto-compact or go cold while you are away. A lane in the middle of a turn never gets a tick. New lanes start with it off.

## Mini App

- **The "lanes need attention" bar clears by itself.** After a restart or another lane action, the Mini App checks the lane list every 2 seconds until the lane has settled, for up to 2 minutes, and checks again when you come back to the app. A reload is no longer needed.
- **Settings load with skeleton rows** instead of a blank page.

## Voice

- **The Google Studio monthly cap is 750,000 characters** (was 250,000).

## Lanes and host

- **Attachment downloads retry after 1, 3 and 8 seconds** on connect, TLS and timeout errors.
- **fail2ban stays running.**
```

## Example: v0.31.1 excerpt

```
# WorldOS v0.31.1

v0.31.1 carries every change in v0.31.0 plus the fixes below. v0.31.0 was tagged but never deployed.

## Voice notes

- **Voice-note transcripts no longer pick up the transcription prompt.** Each note now goes to transcription as one piece with the WorldOS glossary, instead of being split at every short pause.
```

## Before publishing

- Print the bold sentences alone (`grep -o '^- \*\*[^*]*\*\*' CHANGELOG.md`) and read each as a fact a user could check in the product. Rewrite any that names a mechanism, uses a slogan, coined verb or metaphor, or states something the diff does not show.
- For every sentence after a bold sentence, name the diff that proves it. A sentence with no diff behind it does not go in.
- Confirm every pull request in the release is referenced, every bullet is one line, and the file has no tables.

## When it applies

Use this standard for:

- the changelog stamp step of a release;
- GitHub release notes; and
- copies stored in your repository, such as `docs/releases`.

See [`changelog-reference-example.md`](changelog-reference-example.md) for how two v0.19.0 claims failed a check against their pull requests.
