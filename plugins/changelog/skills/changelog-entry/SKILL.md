---
name: changelog-entry
description: MUST use whenever you add, edit or rewrite an entry in any CHANGELOG.md, stamp a release's changelog section, or write release notes (GitHub release text or release files in the repository). Every bullet opens with a bold present-tense sentence that states what the reader now sees or gets, checked against the pull request's diff.
---

# Changelog entry

The authority is [references/changelog-format.md](references/changelog-format.md). Read it before writing. [references/changelog-reference-example.md](references/changelog-reference-example.md) shows why every claim is checked. The model is the v0.31.0 release notes quoted in the format standard.

## Bullet shape

```
- **<The thing> <does what, as a fact the reader can check>.** <Numbers, where to find it, what it replaces.> #NNN
```

## The rules

- Sections are product areas the reader knows, such as "Keep alive for Claude lanes", "Mini App", "Voice", "Lanes and host", "Reviews" and "Tests". A section is never a pull request or a change type.
- The bold sentence states, in the present tense, what the reader now sees or gets. It names the thing first, then what it does. Often it is the whole bullet.
- Anything after it adds only what the reader needs to use or trust the change, such as exact numbers, where to find it, and what it replaces ("instead of a blank page", "(was 250,000)").
- Product and domain names are written as the reader meets them: Claude Code, the Mini App, lane, Settings, `/model`. Commands, settings, units and file names are in code formatting.
- One change per bullet. Strongly related pull requests are grouped into a single bullet when that makes sense; grouping is encouraged.
- End every bullet with its pull-request number or numbers as `#NNN` tokens.
- Never write commit hashes, branch names, people, work dates, process words (gate, review round, swarm, executor), plan codes, hedges, slogans, coined verbs or metaphors. The bold sentence has no em dash.
- Check every claim against the pull request's diff before writing it. If you cannot say what a pull request changes for the reader, read it until you can. Accuracy beats style.
- One bullet per line. No hard wraps and no tables.
- A patch release opens with one plain line saying what it carries.

## Examples

From v0.31.0:

```
- **The "lanes need attention" bar clears by itself.** After a restart or another lane action, the Mini App checks the lane list every 2 seconds until the lane has settled, for up to 2 minutes, and checks again when you come back to the app. A reload is no longer needed.
- **The Google Studio monthly cap is 750,000 characters** (was 250,000).
- **Settings load with skeleton rows** instead of a blank page.
```

From v0.31.1: `v0.31.1 carries every change in v0.31.0 plus the fixes below. v0.31.0 was tagged but never deployed.`

Rejected: **Single-offer channel delivery with start-window re-offers.** It names the mechanism. **Attachments ride the envelope.** It is a coined verb. **The Mini App degrades, never blanks.** It is a slogan. The fact a reader can check is: **The Mini App no longer goes to a white screen or stops responding when something fails.**

## Before committing

Print the bold sentences alone (`grep -o '^- \*\*[^*]*\*\*' CHANGELOG.md`) and read each as a fact a user could check in the product. Rewrite any that names a mechanism, uses a slogan or metaphor, or states something the diff does not show. Then confirm every pull request is referenced and `git diff --check` is clean.
