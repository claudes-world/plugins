---
name: bakeoff
description: "MUST load before writing any prompt for a bake-off entrant. Triggers: bake-off, entrants, competing designs/mockups/drafts, 'N versions', 'give me N drafts', redesign competitions, brainstorming several takes for the human to judge. Load it even if it was loaded earlier in the session or before a context summary; re-invoke whenever you notice yourself steering. Do NOT use for verification swarms or implementation dispatch, where precise specification is the point."
user_invocable: true
argument-hint: "[what is being baked off]"
---

# Bake-off Mindset — open-ended, undirected, isolated

A bake-off mines for ideas. Every instruction the orchestrator adds beyond the human's brief narrows the field and turns N entrants into N variations of the orchestrator's taste. Your taste enters at **judging**, never at **briefing**.

## The rule

**The entrant prompt is: what to make + the human's own words for what good looks like + the deliverable format, publish command and private directory + the competition/effort framing. Nothing else.**

This is a technical challenge, as in the Great British Bake Off: the bakers get a short instruction and no recipe, and each uses their own skills and judgment. An entrant handed a reference is just copying it.

Nothing to look at. Do NOT hand entrants:
- source code paths, existing pages or screenshots, previously chosen or winning designs, reference apps, data schemas, or feature lists — unless the human hands over that exact material for the entrants;
- a design philosophy, "angle", or persona per entrant ("you are the chat-first one");
- feature requirements the human did not state; if the human named a widget, pass it through, do not invent siblings;
- examples or words that carry a pattern ("like Telegram", "terminal-style", "cards");
- rules distilled from your own analysis (a "contract", a checklist) or a preferred structure beyond the format constraints that make the deliverable viewable (self-contained file, size cap, target width).

Do include:
- the human's words for what good looks like ("compact, easy to read, good data organization, Nord meets Tokyo Night") exactly as said, and nothing you added;
- the effort trigger: "plan first, take extra time, think about every piece of good design, go above and beyond, this is a competition";
- permission to exceed (multiple pages/views welcome) and to use their own skills;
- isolation: each entrant works in its own private directory, is told not to look at other entrants, and has a separate publish slug;
- each entrant’s page `<title>` starts with its codename (e.g. `Fir · Health bake-off`) so you can tell minimized pages apart in Telegram;
- the product-voice rule (no "mock/demo/sample" on the artifact).

## Field shape
- Mix models when asked (e.g. 2 Opus and 1 Codex at xhigh) — model diversity is part of the mining.
- Two or three entrants; never more than three. More entrants are hard to compare and may never get judged.
- On a feature space the human already knows, you may first give them a short text inventory to discuss. The inventory is for the human; it never goes into the entrant brief.
- Identical brief to every entrant. If you must differ anything, differ only the codename.
- Run entrants in parallel in PRIVATE, uniquely named directories (e.g. `/tmp/<entrant>-<random>/`) — never the session scratchpad, which is shared by all of one session's subagents. Tell each entrant explicitly.

## Judging
- Give each entrant a random codename that says nothing about its model or brief; the codename is its neutral label, so slugs and paths carrying it are fine. Keep a private codename -> entrant record for the reveal and the revision round.
- Judging is blind. Hand ALL entries to the human at once, unranked, in a shuffled order, each with its link, its own 5-line concept statement and the open questions it raised. Strip anything in a statement or question that names its model, brief or another entrant. Say nothing about who made which entry: no model, brief differences, or orchestrator commentary on any entry.
- Reveal who was who only after the human has judged, and only if asked.
- Your synthesis ("A's grouping + C's linking") comes only after the human's first reaction, and as a proposal for a revision round — one round, not piecemeal edits.

## Closing rule
If you find yourself writing "make it feel like…" or "include a…" that the human did not say, delete the sentence. The brief is theirs; the ideas are the entrants'; the judgment is the human's.
