# The ruling form

Used by cr1-current, Mode 1. The rulings file lives in the private workroom (the folder `config/machine.local.json` names), never in a repo, because it keeps Matthew's words exactly as he said them. Everything that goes to GitHub from it is the plain meaning, scrubbed with cr1-scrub.

The examples below are invented. Numbers, times and issue numbers in them are placeholders.

## The file

Three parts, in this order:

1. **A title line and one sentence:** what programme the file is for, and that it is private working notes whose decisions travel to the specs and issues.
2. **The "In force now" page.**
3. **The entries,** in number order, newest at the bottom.

Numbers run on for the life of the file and are never reused. A new file starts only on Matthew's word, and its first line names the file it follows and the last number there.

## The "In force now" page

The one place a new coordinator, builder or reviewer reads to know what binds today. One line per ruling, newest first, and a second short table for the reversible decisions that bind the build.

```
## In force now

Updated 2026-12-02 09:14 PST, after ruling 12. The words and reasons are in the entries below.

| Ruling | Since | What binds now | Replaces |
|---|---|---|---|
| 12 | 2026-12-02 | A review runs at standard size unless Matthew asks for full in that chat. | 7 |
| 9b | 2026-12-01 | Every builder keeps one status line on the control issue, updated every 30 minutes. | nothing |

| Decision (reversible) | Since | What binds now |
|---|---|---|
| 11 | 2026-12-01 | Two builders never take parts that change the same file. |
```

- Only what still binds. A ruling for one thing (one release, one night) comes off when that thing is done. A replaced ruling comes off when it is replaced; its entry stays, with a banner.
- One line each, the meaning, not his words.
- **Numbers live here once.** When a ruling sets a limit, a count or a time, this page carries the number. Specs and issues cite the ruling ("the limits in ruling 12"), never the number.
- Rebuild the page from the entries when it looks wrong; never patch a line from memory.

**A file with no page yet.** Read every entry. List each standing ruling that nothing has replaced, with its one line; mark any you are unsure of "check with Matthew". Show him the list and write the page on his yes.

## An owner ruling

```
## 12. Owner, 2026-12-02 09:10 PST: "keep reviews at the middle size unless I say otherwise"

- **Read as:** a review runs at standard size. Full size only on his word in that chat, after a usage check.
- **Kind:** standing.
- **Replaces:** ruling 7 (full-size reviews before every release). Ruling 7 is bannered.
- **Touches:** the release spec, its checks section; decision sheet Q3; issue #N; the state board's open questions.
- **Waits on:** nothing.
- **Source:** said in this chat (coordinator, office PC). Recorded 2026-12-02 09:14 PST.
- **Propagation:**
  - [x] In force now page: 12 added, 7 taken off.
  - [x] Release spec: its decisions section names 12 among the owner rulings; the old wording in its checks bannered.
  - [x] Decision sheet Q3: answered by ruling 12.
  - [ ] Issue #N: a scrubbed comment.
  - [ ] State board: the open question taken off (cr1-board).
- **Status:** in force; propagation 3 of 5 done.
```

- **The heading** carries the number, "Owner", the date, the time read from the clock with its zone, and his words in quotes, exactly as said.
- **Read as** is the interpretation and is labelled so. Never wider than his words.
- **Kind** is "standing" or "for <the one thing>".
- **Replaces** names rulings, decisions or spec wording by number and place, or says "nothing".
- **Touches** lists every place that must change for it to bind. Find them by search, not memory.
- **Waits on** names its trigger ("after the next release", "once he has tested it on his seat"), or "nothing". cr1-current's Mode 3 lists the ones a release sets off.
- **Source** says where he said it and when it was recorded. When the two times differ, both are written.
- **Status** moves from "in force; propagation n of m done" to "in force; published" when every row is done or marked n/a. A ruling that changes a rule living in a repo is published only when that pull request has merged.

## Several answers in one message

When he answers a list in one go ("yes to all three", "go with your recommendations"), the message gets one number and each answer a letter. The list he was answering is written out, as it was put to him, because his words mean nothing without it.

```
## 13. Owner, 2026-12-03 08:01 PST: "yes to all three"

Read as accepting the three recommendations put to him at 07:55:

- **13a (Q4):** the new settings page ships hidden until it has been walked once on a seat.
- **13b (Q5):** old saved choices are kept for 30 days, then dropped.
- **13c (new):** each help text stays to one line.

Touches, Propagation and Status: one block per letter when they differ, one shared block when they do not.
```

## A relayed ruling

His words, passed on by someone else (Erick, Ana, another chat), are recorded with the relay named and stay off the "In force now" page until he confirms them.

```
## 14. Owner, relayed by Erick, said 2026-12-03 about 14:30 PST, recorded 15:02 PST: "<the words, exactly as relayed>"

- **Status:** relayed, Matthew to confirm. Not on the In force now page.
```

When he confirms, add one line: `- **Confirmed by Matthew** <date time zone>, in <which chat>.` and then carry it as any other ruling.

## A coordinator's or architect's decision

Not a ruling. It binds the build until Matthew or a later decision reverses it, and it says so on its own line.

**Its number:** the newest owner ruling's number with the next free letter, never a whole number of its own. Whole numbers belong to owner rulings only, so a reader can tell the two apart at a glance. The live rulings file has always worked this way (decisions 147a to 147af sit under ruling 147). It goes at the end of that ruling's section, or at the end of the file if a later section has started:

```
- **14c.** Coordinator decision, 2026-12-03 10:20 PST, reversible, not an owner ruling.
  - **Decided:** the slowest page suite runs last in the quick set, so a builder sees the fast results first.
  - **Why:** one line, from what was seen (a test run, a review, a measured wait).
  - **Reversed by:** one word from Matthew, or a later decision that names this one.
  - **Touches, Propagation, Status:** as for a ruling.
```

Letters are shared with the owner's own multi-part answers under the same number (14a may be his, 14c the coordinator's); each entry says which it is on its first line, and the "In force now" page keeps them in separate lists.

An architect's design decision goes on the decision sheet as a D entry instead, in the sheet's own form, and is cited from here only when it changes how the build runs.

## Banners

A banner is one dated line above what it replaces. The old text stays exactly as it was.

- On a replaced ruling or decision, under its heading: `> **Replaced 2026-12-02 by ruling 12.** Kept for history.`
- When only part of it changed: `> **Amended 2026-12-02 by ruling 12:** <which part>. The rest stands.`
- In a spec or a map: `> **Replaced 2026-12-02 by ruling 12:** <one line>. Kept for history.`
- On a decision sheet Q entry, first line: `**Answered by ruling 12 (2026-12-02):** <the answer>.` The default it carried stays below it.
- On a D entry a ruling reverses: `> **Reversed 2026-12-02 by ruling 12:** <one line>.`

An entry's own words are never edited after it is written. A mistake in the record itself gets a dated line under the entry: `- **Corrected <date>:** <what was wrong and what is right>.`

## The propagation checklist

Every ruling and decision carries these rows. Mark a row "n/a" when it does not apply, and write where each done row was done.

1. **In force now page** updated.
2. **Each spec it touches:** its section "Decisions this spec rests on, and questions it waits on" names it among the owner rulings (decisions in their own list, never mixed); a question it answers moves out of the questions; replaced wording bannered; the standing build rules block bannered and pointed at the new rule when it changes one. A change to the spec's design goes to cr1-spec ("revise the spec for S<n>").
3. **The decision sheet:** a Q answered, a D reversed, each with its banner.
4. **Each cr1 issue it touches:** a scrubbed comment, "Owner ruling N (<date>): <what it means for this issue>", and any label change, read back.
5. **The state board:** an open owner question it answers taken off, through cr1-board.
6. **A rule that lives in a repo** (cr1 `ISSUES.md` section 10, `docs/BUILD_METHOD.md`, a role file, a skill): the item filed (its number), then the pull request merged (its number). When it changes how the code must work, that pull request also adds its line to cr1 `docs/DECISIONS.md`.
7. **The hand-over note:** every row still open when the session ends is listed there, with who owns it.

## Writing it safely

- Read the end of the file again right before writing, write the entry in one go, then read it back.
- The workroom syncs between computers. If a second copy of the file with a computer's name added appears (a sync conflict copy), stop and merge first: entries from both, numbers kept, a number used twice renumbered with a dated note at both places.
- Write the time the clock shows, with its zone. Never a time from memory.
