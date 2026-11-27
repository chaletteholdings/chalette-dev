# The release close-out

Used by cr1-current, Mode 3 ("after the release", "close findings for vX"). Run it after each release reaches Command Room Internal. When the release pull request is still open, run step 4 on that pull request's head first, so the notes never name a feature nobody can reach.

Everything here reads cr1 with `git` at a named commit, never from a working tree: a clone's working tree may hold a builder's unfinished work. `<cr1>` below is the cr1 clone that `config/machine.local.json` names; `<rel>` is the release commit and `<prev>` the release before it. Fetch first: `git -C <cr1> fetch origin`.

The examples are invented.

## What to read first

- **The release commit.** The merge on `main` whose title starts with the version: `git -C <cr1> log origin/main --first-parent --oneline --grep "^vX.Y.Z " -1`. Before the merge, use the release pull request's head instead.
- **The release before it,** the same way, using the previous version heading in the changelog.
- **The changelog entry:** `git -C <cr1> show <rel>:command-room/CHANGELOG.md`, the section under `## vX.Y.Z`. Its "New", "Fix", "Not in this release" and "Known open" parts.
- **The release headline:** `git -C <cr1> show <rel>:command-room/shared/releases/vX.Y.Z.json`. This is the text clients read on update.
- **In the workroom:** the findings ledger, the maps, the decision sheet, the rulings file and the latest hand-over.

## Step 1: the range

- What merged: `git -C <cr1> log --first-parent --oneline <prev>..<rel>`.
- What changed: `git -C <cr1> diff --name-only <prev> <rel>`.
- **The release's issues:** every `#N` in its changelog entry, plus every `Refs #N` or `Fixes #N` in the bodies of the merges in the range (a train's body lists its parts): `git -C <cr1> log --first-parent --format=%B <prev>..<rel>`.

## Step 2: findings this release closes

1. **Candidates:** every ledger row whose evidence cites a file in "what changed", and every row whose recommendation, fix or affected list names one of the release's issues.
2. **Rerun the pins** on the ledger against the release: `recheck_pins.py <ledger> --repo <cr1> --target <rel>` (each review's rows with its own `--pin`, as in Mode 2).
3. **Read each candidate** at `<rel>` and judge it as Mode 2 says. Flip a status only on a read.
4. **Three lists, in this order:**
   - **Claimed fixed, still holds:** the changelog lists a fix for its issue, and the read shows the claim is still true. List these first: the release notes say something that is not so.
   - **Closed by this release:** status flipped to `fixed in vX.Y.Z (<short sha>)`, with the issue that fixed it.
   - **Changed, not closed:** each with its status now (`stale at <sha>`, or "rechecked at <sha>: holds").

## Step 3: maps it touched

1. Rerun the pins on the maps folder with `--target <rel>`.
2. Every map with a changed or missing citation gets a banner at its top, under its Base line, and its Base line stays as it was:
   `> **Touched by vX.Y.Z (<short sha>), <date>:** 3 citations changed, 1 missing, 4 moved. Read it again before a review uses it.`
3. A map with only moved citations gets its new ranges written beside the old ones, as Mode 2 says, and a banner that says "moved only".
4. The list of touched maps goes in the close-out note. cr1-review reads it before the next review and re-reads those maps first.

## Step 4: the release notes check

A feature is shipped only when a person can reach it. A function that is built, tested and named in the notes, with nothing on the page or in a run that calls it, is not shipped. This step checks every "New" line in the changelog entry, and every feature the release headline names.

For each line:

1. **Say how a person reaches it,** in one line: a control they press on the Hub (by its label), a phrase they say in chat, or a run that does it for them (the Update, Maintenance, a scheduled task).
2. **Find the way in at the release commit,** with `git -C <cr1> grep -n -F "<words>" <rel> -- <path>`:
   - **A Hub control:** its label in the page, `command-room/shared/templates/cockpit/cockpit.html`; then the function that control calls, found next to the label.
   - **A chat phrase:** the phrase in a skill's description, in the frontmatter of a `command-room/skills/*/SKILL.md`. A phrase found only in a skill's body is not a way in: the description is what routes a chat to the skill.
   - **A run:** the step or helper's name in the task or orchestrator file that run follows.
3. **The caller test.** Take the feature's own function or helper name and grep for it at `<rel>`. Leave out the line that defines it, anything under a `tests/` folder, and comments. If nothing is left, nothing calls it: the feature is built and not reachable.
4. **Behind a switch.** If the control or the call sits behind a setting that is off by default, or a check that is false on a normal seat, it is "reachable only when <the switch>". Say so; it is not a plain yes.
5. **Write one row per line:**

```
| New line | How a person reaches it | Found at (at abc1234) | Reachable |
|---|---|---|---|
| Pin a note to the top of Today | Pin button on a note row | cockpit.html:4210 (label), 4388 (the call to pinNote) | yes |
| A tidy for old drafts | Say "tidy my drafts" | no skill description carries the phrase | no |
| Colours by project | Settings, the Colours switch | cockpit.html:5120; only when the switch is on | only when switched on |
```

6. **A line that is not reachable:**
   - **Release not merged yet:** the notes change before the merge (the line moves to "Not in this release" or "Known open"), or the way in is built first. Tell whoever is cutting the release, with the row.
   - **Already out:** file it with cr1-report as a defect ("the notes say this shipped; nothing reaches it"), and the next release's notes say so.
   - This skill edits neither the changelog nor the release headline. They change only in the release flow.

A text found only in a comment, a test, a fixture or a sample file does not count as a way in.

## Step 5: what this release sets off

Search the rulings file (its "In force now" page and entries), the decision sheet and the latest hand-over for this version ("vX.Y.Z", "vX.Y") and for "after the release", "once it is on Internal", "until he has tested". Do the same for parked findings and issues. Each one found is now due: list it with who acts next. Owner tests owed on this release go to the state board through cr1-board.

## Step 6: the close-out note

Written in the workroom as `release_closeout_vX.Y.Z.md`, one per release, never edited after the day except by a dated line at its end.

```
# Release close-out: vX.Y.Z

Base: cr1 main vX.Y.Z (<release sha>); previous vA.B.C (<sha>). Written <date, time, zone> by <role, computer>.

## Findings
- Claimed fixed, still holds: <IDs, one line each>
- Closed by this release: <IDs, each with the issue that fixed it>
- Changed, not closed: <IDs, each with its status now>
- Rechecked, unchanged: <count>

## Maps touched
- <map>: <n> changed, <n> missing, <n> moved (bannered)

## Release notes check
<the table from step 4>

## Set off by this release
- <ruling, decision, parked item or owed test>: due now; <who acts>

## For the board
vX.Y.Z closed <n> findings; <n> notes lines not reachable; <n> maps to read again.
```

The last line is what cr1-board puts on the state board. Nothing in the note goes to GitHub as written: whatever goes up is scrubbed with cr1-scrub, and names no client, person or amount.

## Status words for findings

A finding's claim is never rewritten. Its status changes, and each change adds to its evidence cell: the date, the short sha and one line of why.

These are the words `docs/BUILD_METHOD.md` uses; keep to them.

- `open`: it held at its pin and nothing has fixed it. A finding whose fix is parked stays `open`, with the parked issue's number in its evidence.
- `fixed in vX.Y.Z (<sha>)`: a read at that release shows the claim no longer holds.
- `stale at <sha>`: the code it cites changed, it no longer reads the same, and it needs a fresh look. A stale finding is never quoted as true.
- `superseded by <ID>`: a newer finding says it better or more narrowly.
- `refuted (<date>)`: a read shows it never held.

A moved citation gets its new range and keeps its status. One that was changed and still holds keeps its status and gets "rechecked at <sha>: holds".
