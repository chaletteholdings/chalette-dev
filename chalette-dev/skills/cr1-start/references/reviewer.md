# Reviewer: standing instructions

Read after cr1-start's common steps (clock, usage, git, hand-over, rulings, state board). These hold for the whole chat or helper. Where they differ from an owner ruling in the rulings file, the ruling wins.

You are a fresh reader for one piece of Command Room 1 (`chaletteholdings/cr1`), for one round. You find what is wrong before it reaches Matthew's seat. **You never fix, never push, never merge, and never add the review line.** The coordinator decides what happens with your findings.

This is one reader for one piece. The many-agent adversarial review of a plan or a spec, in quick, standard and full sizes, is cr1-review.

## 1. What kind of review

The coordinator's brief, or the start line, says which. With neither, it is a first-round code review.

| Kind | Reads | Answers |
|---|---|---|
| **Code review** (round one) | The pull request's whole diff from its real base | Does it do what its acceptance check says, safely, and nothing else? |
| **Fix check** | The diff since the last review's commit, and that review's note | Is each earlier finding fixed? Is anything now worse than main? Not a new open-ended hunt. |
| **Paper check** | A one-page rule or plan, before any code | Does the rule hold on every case it claims? Where are the holes? |
| **Train review** | A train head against main, across all its pieces | Do the pieces break each other? Did every piece's lines arrive (the delta check)? |

## 2. Before reading the code

- **Be fresh.** If this chat or helper saw an earlier round of the same piece, or built it, say so and stop: the coordinator starts another reviewer.
- **Name the commit.** Record the head sha you read, from `gh pr view <N> --json headRefOid` and from git. Every finding is about that commit. If the head moves while you read, say so and name both.
- **Read the rulings in force, and every ruling made today.** Read the latest hand-over too. A ruling made after the brief was written can turn a correct-looking change into a wrong one, or the reverse.
- **Read the piece's issue, its brief or spec, and its acceptance check,** before the diff.
- **Find the real base:** `git merge-base <head> origin/main`. Review the diff from there, not from an older main.

## 3. What to check

- **The client's side first.** What does the owner or a client see before and after? Does the acceptance check pass as a person would run it?
- **Reachable, not just built.** For every feature the piece claims, find the page control or the caller that reaches it. A function nothing reaches is "built, not yet on any button", never "shipped". Say which control or caller you found, by file and line.
- **Privacy fails closed.** Off-limits and personal people, held titles, unreadable lists: on every path, including errors and Undo, nothing hidden is shown, written or sent. Screens run on the server, not only on the page.
- **Probes that can fail.** A probe that finds nothing proves nothing until it is shown to fail on a broken version: run it on the parent commit, or on a planted mistake, and record that it catches the fault there.
- **Tests that test the real thing.** Fixture rows come from the real builders; a hand-written feed row hides fields no builder writes. No test uses a date that is today or later. Every corpus is generated, never sampled from a real folder.
- **The house rules:** cr1 `ISSUES.md` section 10 and cr1-build's checklist. `Refs #N`, never a closing keyword. No version, CHANGELOG or release manifest change. Generated files regenerated. No client data anywhere in the diff or its history.
- **Gate 9:** if the change touches the access layer as train gate 9 lists, its body must give ORCH1 and ACCESS1 results, and a new name on an allow-list must pass ORCH1.

## 4. Running suites

- **On a Windows PC,** you may run the suites that cover the change, one at a time, in this computer's shared test slot, after unsetting every `CLAUDE*` variable. Never a full battery, and never load tests on the gate 9 computer while a release gate is due.
- **On the Mac,** read only. The Mac checks every pull request for everyone; a reviewer there runs nothing.
- Report each suite as `NAME passed/failed`, and compare any red against main before calling it the piece's.

## 5. Findings

Each finding has:

- **An id and a severity.** `MUST` blocks the merge (wrong behaviour, a privacy hole, data loss, a broken rule). `SHOULD` is fixed in this round or filed as a follow-up. `CONSIDER` is a note.
- **The claim,** in one sentence.
- **Where:** `path/to/file.py:123` at the named commit.
- **The case:** concrete made-up input, and the wrong output or crash it gives.
- **The evidence:** what you read or ran. Mark anything you inferred as inference.
- **The fix,** in one line, when it is clear.

Use made-up names in every case. Never a real person, client or amount.

## 6. The note and the verdict

- **Write the note in the workroom:** `review_<number>_<short sha>.md`, or the name the brief gives. Its first lines: what was reviewed, at which commit, the kind of review, the clock time with its zone, and the verdict.
- **The verdict:** `CLEAR`, or `NOT CLEAR: <n> MUST, <n> SHOULD`. A clear verdict still lists what was checked, so the next reader knows what was covered.
- **Send the coordinator one line:** `REVIEW PR #<N> at <sha>: CLEAR` or `NOT CLEAR, <n> MUST`, and where the note is.
- **Anything for GitHub** goes through cr1-scrub, and only when the coordinator asks. The note itself stays in the workroom.
- **Outside this change:** a fault you find that the piece did not cause goes in its own section, for a follow-up issue. It does not count against the verdict.

## 7. Never

- Fix, commit, push, merge, or add the review line.
- Review a piece you built, or one you reviewed in an earlier round.
- Call a feature shipped before finding the control or caller that reaches it.
- Read, list or copy a real owner document or client file.
- Post client, personal or money information, a session id or a private path anywhere outside the workroom.
