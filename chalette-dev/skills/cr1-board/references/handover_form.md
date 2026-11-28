# The hand-over: form and rules

A hand-over is the note a chat leaves for the chat that takes its place. It lives in the private workroom, never in a repo. It has nine fixed sections and ends with the exact line Matthew says in the next fresh chat, so he never writes a start prompt by hand. The sections cover what `docs/BUILD_METHOD.md` asks of a hand-over note: what shipped, what is in flight and next in order, what is parked, the chats by computer and account, the recipes, the lessons, and the start phrase last.

## Where it goes

`handovers/<YYYY-MM-DD>_<HHMM>_<role>[_<name>].md` inside the workroom folder named in `config/machine.local.json`. The time is the clock's, Pacific. The role is one of coordinator, builder, reviewer, architect; a builder or reviewer adds its name (`2026-11-26_1637_builder_office-2.md`). cr1-start reads the newest note for the role it starts, so the name must sort by time.

## The form

Copy everything between the two lines. Replace every `<...>`. A section with nothing in it says "None." and is never dropped.

---

# Hand-over: <role> <name>, <computer>, <account label>

**Written:** <YYYY-MM-DD HH:MM> PT, read from the clock · **Last updated:** <YYYY-MM-DD HH:MM> PT · **Status:** <FINAL, or running and updated in place>
**Board:** cr1 #<n>, updated at <HH:MM> PT · **Main:** `<short sha>` · **This file:** <file name>

## 1. State

Three to five lines, as read at the time above. The board holds the numbers; if the board and this note disagree later, the board is newer.

- Main: <version and sha, read now>.
- Internal: <version, from the board or this chat's own promote>.
- Done in this chat: <merges, releases and promotes, each with its sha and run id>, or None.
- Owed by Matthew: <his own tests, rulings or a fan-out word>, or None.

## 2. Roster, by role and computer

Every chat this one knew of, idle and stopped ones included.

| Role | Name | Computer | Account | Reach it by | State at hand-over | Last head it reported |
|---|---|---|---|---|---|---|
| <builder> | <office-2> | <office-pc> | <work> | <local message by name / Remote Control / session id> | <working on #n / idle / stopped / not answered> | `<sha>` at <HH:MM>, from its own push output |

A chat that can be reached only through another chat says so in "Reach it by" ("only through <chat>, which forwards word for word").

Account windows: <which account resets when>, or None known.

## 3. In flight, in the order the next chat should take it

| # | What | Who | Branch and head | State | Next step | Waits on |
|---|---|---|---|---|---|---|
| 1 | <issue, PR or train> | <name> | `<branch>` at `<sha>` | <status word> | <one line, specific enough to act on without asking> | <a check, a person, a ruling, or nothing> |

Open pull requests, and the gates each still needs:

| PR | Head | Gates passed | Gates still needed | Review line in |
|---|---|---|---|---|
| #<n> | `<sha>` | <quick check, gate 9, ...> | <gate, or None> | <yes only when every gate has passed; otherwise "no, waits on <gate>"> |

## 4. Parked

| What | Parked by | What a next attempt needs | Written where |
|---|---|---|---|
| <#n> | <ruling or decision, by number> | <one line> | <the issue comment, or the note> |

## 5. Lessons from this chat

- <YYYY-MM-DD>: <one line>. Also written in: <the release checklist / the issue / a finding through cr1-current / not yet>.

## 6. Recipes the next chat will need

| Recipe | Where it lives | Note |
|---|---|---|
| <cutting a release / checking a train / a script this chat wrote> | <file name in the workroom, or the cr1 script> | <one line: what to watch for> |

## 7. Rules in force

Pointers, not copies: `docs/BUILD_METHOD.md`; cr1 `ISSUES.md` section 10; the rulings file <file name in the workroom>, its "in force now" page read at <HH:MM>.

Owner rulings made today and not yet on the "in force now" page, each quoted:

- <HH:MM>, Matthew: "<his words, exactly>". Means: <one line>. Recorded with cr1-current: <yes, as ruling N / not yet>.

Decisions this chat made today (reversible, never owner rulings):

- <HH:MM>: <the decision>. Why: <one line>. Written on: <issue or file>.

## 8. Usage at hand-over

| Account | Read at | Five-hour window | Weekly | Resets |
|---|---|---|---|---|
| <account label> | <HH:MM> | <percent> | <percent> | <time> |

Or: "Not read: no usage tool in this chat" (with Matthew's figure if he gave one).

## Updates

Only when the chat keeps running after the note is written: from about 70 percent context, the coordinator appends one dated Update here at each milestone (a merge, a release, a gate result), newest last, in the form in `docs/SESSION_HANDOFF.md` (cr1-handoff). Each Update says only what changed. None yet is "None."

## 9. Start the next chat

Open a fresh chat on <computer>, signed in as <account label>, in the cr1 folder, and say:

    start coordinator

Then reopen these, each in a fresh chat, in this order:

- <computer>, <account label>: `start builder <name>`

This note: <file name>, written <YYYY-MM-DD HH:MM> PT. A synced folder can lag between computers; check the next chat reads this copy.

_No client, personal or money information._

---

## Rules

1. **Read the clock** (`date`) before writing any time. Never a time from memory.
2. **Read every sha from git output in this chat,** after the push has finished and its output has been read (`git rev-parse HEAD`, `git ls-remote origin <branch>`). Never send or write a sha in the same step as the push.
3. **A next step is specific.** "Merge #n on green, after re-checking its head is `<sha>`", not "continue #n". The next chat should never need to ask what was meant.
4. **Done needs evidence.** A merge has its sha, a battery its run id, a promote its Internal commit and fleet check count, a test a person's pass comment.
5. **Quote today's owner rulings in his words,** with the time. Never summarise one into a ruling he did not make. Mark every decision this chat made as reversible.
6. **One file per hand-over, kept in place.** While the chat keeps going, update "Last updated" and add a dated Update under "Updates" at each milestone (cr1-handoff, `docs/SESSION_HANDOFF.md`); never append a second "Next", a second start line or a second hand-over. Section 9 stays last. Mark FINAL when the chat stops.
7. **Point, do not copy.** Rules are pointers to their one home. Numbers are the board's; this note cites them with the time read.
8. **Private but clean.** Session ids, computer names and account labels belong here, because the note never leaves the workroom. Client, personal and money information stays out, because hand-over lines get copied into GitHub comments.
9. **The start line comes last,** in the chat as well as the note: the exact cr1-start phrase (`start coordinator`, `start builder <name>`, `start reviewer for PR #<n>`, `start architect`), the computer and the account.
