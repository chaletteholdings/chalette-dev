# How we build Command Room

The one method every role skill reads: `cr1-start`, `cr1-board`, `cr1-handoff`, `cr1-review`, `cr1-spec` and `cr1-current`. Matthew reads it too. Written 2026-11-26. It changes by pull request to this repo, and Matthew merges.

Two rules of precedence. The merge, train and release gates have one home, cr1 `ISSUES.md` section 10; this file describes the loop around them and points there rather than restating them. Where this file, or section 10, disagrees with a newer owner ruling, the ruling wins, and `cr1-current` files the fix to the older text the same day.

## The short version

Command Room is built by Claude chats on three computers, steered by Matthew, who is not technical and should never write a prompt by hand. Each chat has one role. He starts it with one phrase in a fresh chat, and it reads this method, its role notes, the latest hand-over and the state board before anything else.

**The five things to say.**

- **"start coordinator"** (or builder, reviewer, architect): `cr1-start` opens that role on this computer.
- **"where are we"**: `cr1-board` gives the state in a minute. **"hand over"** writes the note the next chat needs and ends with the exact line to say. When a chat's context window fills, `cr1-handoff` keeps that note current and the coordinator starts its own successor ([SESSION_HANDOFF.md](SESSION_HANDOFF.md)).
- **"review this plan"**: `cr1-review` runs an adversarial review, quick, standard or full.
- **"spec R2"**: `cr1-spec` writes a spec in the S-form.
- **"Matthew ruled ..."**: `cr1-current` records the ruling and updates everything it touches the same day. **"after the release"** rechecks what the team knows against the new code.

**The loop in one line.** Matthew rules, the architect specs, the coordinator slices, builders build, a fresh reviewer reads each piece, the coordinator trains and merges, the Mac checks, the release goes to Command Room Internal, Matthew walks it on his own seat, and a client gets it only on his word.

**Who decides.** Matthew: rulings, his own tests, every client release, these rules. Ana: the checker Mac, the battery, the quick check, this toolkit. The architect and the coordinator: reversible choices, written down. Nobody guesses a ruling; a question waits with a default, and silence is never a yes.

**Matthew's week.** Read the top of the board. Answer the questions that fall due. Walk what waits on your test. Say yes or no to each client release. Everything else runs without you.

**How it stays current.** Every claim names the commit it was read at, and after each release a script rechecks every cited line. Every ruling gets a number and reaches what it touches the same day. Old documents get a banner, never a deletion. Every number lives in one table. A lesson that repeats becomes a rule here, and since every role reads this file at start, one edit reaches every new chat.

**Usage.** Read it at every milestone. Size a review to the job: about 8 agents, 25, or 120 only on Matthew's word. A review of about 129 agents hit the limit twice.

## 1. The roles

One chat, one role: a chat that builds cannot answer mid-step and fills its memory fast.

| Role | Does | Never | How many |
|---|---|---|---|
| **Owner** (Matthew) | Rules, walks releases on his own seat, says yes or no to each client release, merges what only a person may, changes these rules | Writes prompts or code. Every role talks to him in plain words, one question at a time | One |
| **Architect** | Writes the decision sheet and the specs, runs reviews of plans | Builds, merges, presents an owner question as decided | One, usually on the checker Mac |
| **Coordinator** | Keeps the work list, gives out pieces, combines trains, merges through the gate, cuts releases and promotes to Internal on a green battery, keeps the board, writes hand-overs | Builds, promotes to a client without Matthew's word, changes the checker or the battery | Exactly one, held by a lease |
| **Builders** | Build one piece each in a fresh helper on a fresh worktree, paper rule first where owed, test on their own PC, push at their turn | Merge, promote, touch a client repo, read the owner's real files | Up to Matthew's ceiling, read from the rulings in force |
| **Integrator** | A builder that combines reviewed pieces into one train branch | Changes code, or resolves a real conflict alone | One per train |
| **Reviewers** | Read a piece or a plan with fresh eyes and name the commit read | Fix what they review | Up to the same ceiling |
| **Ana** | Owns the checker Mac, the battery, the quick check and this toolkit, and changes them without waiting | Overruled there by a coordinator | One |
| **Erick** | Owns design (page looks, the design system, options for Matthew) and tests on a second seat | Decides; his calls are proposals | One |

## 2. The skills and when to say what

The six build skills, all in this plugin:

| Skill | Say | What it does | Not this one |
|---|---|---|---|
| `cr1-start` | "start coordinator", "start builder" (optionally a name), "start reviewer for PR #N", "start architect", "set up this computer", "what can this computer run" | Reads this computer's settings, usage, git, the latest hand-over and the board; takes the lease for a coordinator; loads the role's instructions; says what it picks up first | "where are we" (cr1-board) |
| `cr1-board` | "where are we", "state board", "update the board", "hand over", "write the handover", "I'm near my limit", "what's on main", "what's on Internal" | Reads and updates the state board; writes the hand-over, ending with the start line for the next chat | "start coordinator" (cr1-start) |
| `cr1-handoff` | "check my context", "start the next coordinator", "builder handoff", and in a coordinator at every milestone | Reads the context gauge; from about 70 percent keeps the hand-over current with dated Updates; at about 85 percent the coordinator starts "Coordinator N+1" and the switch; builders write a short note at about 80 percent | "hand over" (cr1-board) |
| `cr1-review` | "review this plan", "pressure-test this spec", "audit this plan", "adversarial review of ..." | Maps, lenses, skeptics on the serious findings (one each, or four each in a quick review), a completeness critic and a scribe; files findings in ledger form | One pull request's review inside a build (cr1-build) |
| `cr1-spec` | "spec R2", "write the spec for #N", "spec this release", "turn this ruling into a spec" | Writes a spec in the S-form, cuts it to the cap with a summary on top, runs a critic, revises, checks nothing was lost from the long draft, lists it in its pack's index | "get #N ready" (cr1-desk) |
| `cr1-current` | "record this ruling", "Matthew ruled ...", "recheck the findings", "what's gone stale", "after the release", "close findings for vX" | Numbers rulings and carries them where they bind the same day; runs the pin recheck and flips finding statuses per release | Filing a bug (cr1-report) |

The older skills keep their jobs: `cr1-desk` ("what's pending to build"), `cr1-report` ("report this"), `cr1-test` ("what needs me") and `cr1-scrub` ("scrub this", before anything reaches GitHub). Building one issue is `cr1-build`, inside cr1.

**A normal day.** "Start coordinator", then "start builder" in a few more chats. "Where are we" from anywhere. When a chat runs low, "I'm near my limit", then the hand-over's last line in a fresh chat. A new computer, once: "set up this computer".

## 3. Which computer runs what

Each computer's `chalette-dev/config/machine.local.json` says which computer it is, its account label, the roles it may run, where its clones and the private workroom are, and its test slot. "Set up this computer" writes it; it is never committed. When a computer goes quiet: [trains/THREE_COMPUTER_PLAYBOOK.md](trains/THREE_COMPUTER_PLAYBOOK.md).

| Role or job | Where it runs | Why |
|---|---|---|
| Quick check on every pull request, full battery on main at section 10's cadence, full battery at each release commit | The checker (the always-on Mac), on its test runners, with no chat | Everyone waits on it, so it never builds |
| Architect | The checker, or either PC | It runs no tests |
| Coordinator | Either build PC, one at a time; the one most likely to stay on | It talks to GitHub, not to the other computers |
| Builders | Either build PC | One test slot per PC, but builders mostly write, so a few per PC rarely wait |
| Heavy checks on a train's head (the access and orchestrator suites) | One quiet build PC, under its test lock | Load on the same PC makes them time out |
| Reviewers | Either build PC | They read local heads where the branch lives |
| Release cut and promote | The build PC set up to promote, after the checker's battery is green | The script runs from a PC; its battery runs on the checker |

**Two accounts.** A chat can message only chats started on its own account, so a coordinator works with builders on its own account, and the hand-over says which account each builder is on.

## 4. The loop

Merge and release gates in full: cr1 `ISSUES.md` section 10.

| Step | Who | What comes out, or what must be true | Skill |
|---|---|---|---|
| 1. Ruling | Matthew | Numbered, and carried the same day into everything it touches | `cr1-current` |
| 2. Spec | Architect | S-form, a summary on top, within the word cap, checked by a critic, revised, loss-checked against its long draft, indexed | `cr1-spec` |
| 3. Plan review | Architect | Findings in ledger form, each checked by a skeptic; the decision sheet updated | `cr1-review` |
| 4. Slices | Coordinator | One piece per builder, with lane, dependencies and acceptance test. A piece that can write the wrong thing, send without Matthew's word, expose information, or stop the Hub or Maintenance gets its own scrubbed `critical` issue | `cr1-desk`, `cr1-report` |
| 5. Paper rule | Builder, then reviewer | One page before code with matching, decision or privacy logic | |
| 6. Build | Builders | One branch per piece from current main, synthetic files only | `cr1-build` |
| 7. Piece review | Fresh reviewer | One round, then `Review: round 1 done`; second-round findings become a follow-up issue | `cr1-build` |
| 8. Train | Integrator, then coordinator | Pieces combined and checked on the train head; full quick set and heavy checks where they apply; main merged in before the review line; the auto-merge gate merges | |
| 9. Mac battery | The checker | Full battery on main at section 10's cadence, and at the release commit. A new red stops merging | `battery` |
| 10. Internal | Coordinator, without asking (standing owner ruling) | Promoted on a green Mac battery at the release commit; notes name only what a press reaches; `needs UAT` on critical fixes | |
| 11. The walk | Matthew, and Erick on his seat | A person's test of critical fixes; a team pass waits for Matthew's sign-off | `cr1-test` |
| 12. A client | Coordinator, on Matthew's word | His yes each time, after his own walk where he asked for one, with the PC battery question. Never on silence | |
| 13. After the release | Coordinator or architect | Pins rechecked, findings flipped, board updated | `cr1-current`, `cr1-board` |

Beside the loop: a small Hub-page-only change may take section 10's fast lane. Nothing waits without a real dependency. A train freezes when its headline pieces are in. Critical pieces have had fix checks until clear, or been parked at a bar stated before round two; until Matthew rules on that, gate 7's one round is the written rule.

## 5. The artifacts

Drafts and anything that might carry a client detail live in the private **workroom**. Only scrubbed text reaches GitHub.

| Artifact | What it holds | Where | Kept by |
|---|---|---|---|
| **Rulings file** | Owner rulings, numbered and dated; coordinator decisions beside them, marked reversible; an "in force now" front page | Workroom | `cr1-current` |
| **Decision sheet** | D and Q entries for one programme of work | Workroom | Architect |
| **Specs** | One per release or plan piece, in the S-form | Workroom; scrubbed extracts on issues | Architect |
| **State board** | One tracking issue: main, Internal, client repos by count and version with no names, what a person has tested, what is in flight, Matthew's open questions, the coordinator's lease | cr1 | Coordinator, through `cr1-board` |
| **Control issue** | The work list, claims, hand-offs, builder status lines | cr1 (the playbook names it) | Coordinator |
| **Review maps** | One map per area of the code, read at a named commit | Workroom | `cr1-review` |
| **Findings ledger** | One line per finding: ID, claim, tags, confidence, evidence, status | Workroom | `cr1-review` adds; `cr1-current` flips |
| **Hand-over note** | Where the last chat stopped, in the form below | Workroom | `cr1-board` |

**D and Q entries.** A D is a reversible design choice the architect makes so work can move; Matthew reverses one with a word. A Q is Matthew's, because it touches a ruling, privacy, a client, money or a critical behaviour: options in a line each, a default, and the stage it is needed by. At a freeze an unanswered Q is built on its default, named as unanswered, and kept open on the board; one with no safe default never goes ahead on silence. An owner ruling beats the sheet; the sheet beats a spec.

**The S-form.** Every spec opens with a summary of at most eight numbered lines, which is all Matthew needs to read, and stays within a word cap (`cr1-spec` holds the number). Its long first draft is kept beside it, so a loss check can show nothing was dropped in the cut. Then these parts, in this order:

1. Outcome, in one sentence.
2. Cut from the source: what it leaves out of the release, by id.
3. What the owner sees, every state in plain words.
4. Out of scope.
5. Design, every action in one of three lanes: at once on the page; in seconds, through a press and a run; or in the background.
6. People: carried as a field on every row, and how hidden people stay out.
7. Decisions it rests on and questions it waits on, each with its default. Never an owner question presented as decided.
8. Pieces for builders: lane, dependencies, acceptance test on synthetic data.
9. Checks: automated, plus what a seat must show.
10. Must never break.
11. Sources, the commit read, and what was not read.
12. Problems with the decision sheet, Matthew's choices first.

At its top sits the standing build rules block, word for word from `cr1-spec/references/standing_build_rules.md`: book writes only through the write door; feeds add fields and never reshape or drop one; synthetic files only; scrub before GitHub; a new task, helper or skill meets the battery's house rules.

**The hand-over note.** `cr1-board`'s form (`cr1-board/references/handover_form.md`), in nine parts: the state, read from the clock and the board; the roster by role, computer and account; what is in flight, in order; what is parked and what a next attempt needs; lessons; the recipes the next chat will need; the rules in force, with today's rulings quoted; usage; and, last, the exact line for the next fresh chat, for example: say "start coordinator".

## 6. Standing rules, and why

| Rule | Why |
|---|---|
| No client, prospect or personal information and no money figure on GitHub, ever; scrub everything posted | History is hard to clean, and some repos are public |
| Builders use synthetic files only, and never read, list or copy a real owner document, even as a temporary copy | A builder once copied hundreds of real files to measure a feature; nothing leaked, but the figure was unusable |
| A ruling is never guessed; a question goes to Matthew with a default and stays open | A guessed ruling reverses his word unseen |
| One coordinator at a time, held by a lease on the state board. A second one waits for Matthew to say which stays | Two mergers race the same main |
| Builders never merge, never promote, never touch a client repo | One merge desk keeps main in order |
| One issue, one branch, one pull request. Update a branch by merging main in, never by rebase or force-push | Force-push is refused here, and a rewritten branch no longer matches its review |
| A builder never ends its turn while a check runs: it waits, or says exactly what it waits on | A chat acts only inside a turn; builders once sat idle for hours with work unpushed |
| Report a commit id or "pushed" only after reading the push's own output, in a later step | Two wrong ids were reported in one day; once the privacy hook had blocked the commit |
| Paper first: a one-page rule, checked by a reviewer, before any matching, decision or privacy-fence logic is built | Two paper checks found ten holes in twenty minutes where five build rounds had not converged |
| Page tests take every feed from the real builder | Hand-written test rows hid fields no builder writes |
| Feeds add fields and never reshape or drop one | Released pages read the new feeds |
| Never call a feature shipped until the control or caller that reaches it is found | A release note once said a feature shipped when its code had no button |
| Before reviewing or speccing, read the rulings file and the latest hand-over for same-day rulings | A plan once missed a stream Matthew started that same afternoon; only the review's last critic caught it |
| Every review, map and spec names the commit it read | Line numbers moved by hundreds between two releases mid-review |
| Run the full quick set before a train's pull request; merge main in right before its review line | Some guards live in another tier; the auto-merge gate holds a pull request whose files main changed |
| No load or stress tests on the PC running a release gate's heavy checks | A heavy suite once timed out from the team's own load |
| Read the clock before writing a time into any note | Chats guess times, and a wrong one misleads the next chat |

## 7. How knowledge stays current

**Pins.** Every map, finding set, spec and review output opens with its base line, `Base: cr1 main vX.Y.Z (<sha>)` (the older maps' `Build: cr1 main vX.Y.Z, commit <sha>` reads the same), and cites code as `path/to/file.py:123` or `file.py:120-140`. A map that cites one file hundreds of times may give it a short key (`H:123`), declared once in a table row near its top: ``| H | `command-room/shared/scripts/cockpit_helpers.py` |``. An undeclared key cannot be rechecked. A claim with no commit is a guess.

**The recheck.** `chalette-dev/skills/cr1-current/scripts/recheck_pins.py` compares each citation between its pinned commit and current main, from git's own diff, and answers: unchanged; changed (the cited lines were touched); moved (only the line numbers shifted, with the new range); or missing (the file is gone). A key that names a file outside the repo (a note, a hand-over) is listed as outside and never checked. It is exact, so judgment is needed only on "changed". On the review maps of 2026-11-26 it was checked line by line against git: every moved and changed row was right.

**Status flips, never rewrites.** A finding's claim is never rewritten. Its status changes, and its evidence grows: open; `fixed in <version> (<sha>)`; `stale at <sha>` (no longer reads the same and needs a fresh look); superseded by another finding; or refuted. A moved citation gets its new range and keeps its status. A changed or missing one is read before its status moves, never flipped on the script's word alone; one that still holds gets "rechecked at <sha>: holds".

**Event triggers.** The recheck runs on events, not on memory:

| When | What runs |
|---|---|
| A release reaches Internal | "after the release": recheck pins, close what it fixed, list the maps it touched, check its notes against what a press reaches, update the board |
| Matthew rules | "record this ruling": number it, update the front page, carry it where it binds, banner what it replaces |
| A spec is about to freeze | Recheck the pins it cites; list its unanswered questions on the board |
| A review starts | Read the same-day rulings and the latest hand-over; recheck the findings it builds on |
| A chat nears its limit or a session ends | "hand over" |
| A chat's context window passes about 70 percent (coordinator) or 80 percent (builder) | cr1-handoff: Updates to the hand-over, then the successor ([SESSION_HANDOFF.md](SESSION_HANDOFF.md)) |
| Once a week | "what's gone stale" |

**Banners, not deletions.** A replaced document keeps its text and gets a dated banner naming what replaces it, as `trains/CHAT_PROMPTS.md` now does for `cr1-start`. A banner is the one mechanism that has reliably stopped a retired argument from being run again.

**Numbers in one table.** A version, count or date lives in one table with a status per line, and everything else cites it; for build state, that is the board. Copied findings stay true; copied numbers drift.

**A ruling is not finished until its mechanism is published.** A ruling that lives only in a chat or the rulings file does not bind the next build. The same day, `cr1-current` carries it into the specs, the decision sheet and the issues the next chat reads, and files the pull request any repo rule needs, keeping that open until it merges.

**Lessons become rules.** Each hand-over lists its lessons. One that repeats, or costs enough, becomes a standing rule here by pull request, with its reason, and the next chat reads it at start.

## 8. Pacing usage

Every chat, helper and review agent spends its account's usage: a five-hour window and a weekly allowance.

**Read usage at every milestone:** when a role starts, before starting any builder or reviewer, after each merge and release cut, before any review, and before a hand-over. Where the app has a usage tool, the role calls it; otherwise it asks Matthew.

Their one home is the rulings file's "in force now" page; this table shows them as they stood on 2026-11-26. The ceiling and the 80 percent band are Matthew's (ruling 148). The 90 percent band is a coordinator decision (147j), reversible. The weekly row is this method's default until he rules.

| Usage of the five-hour window | What runs |
|---|---|
| Under 80 percent | Normal work, within Matthew's ceiling (six builders and two reviewers at once) |
| 80 percent | The release path and reviews already running carry on; nothing new starts |
| 90 percent | Only machine runs already going carry on; the coordinator writes the hand-over |
| Near the weekly limit | Hand over at a clean stop: builders push and write where they stopped; work moves to the other account |

The coordinator's chat costs most per turn, so it batches turns and gives every job to a fresh helper.

**The context window is a separate gauge.** It is how full one chat's memory is, not the account's allowance, and it has its own thresholds in [SESSION_HANDOFF.md](SESSION_HANDOFF.md): the coordinator keeps the hand-over current from about 70 percent and starts its successor at about 85 percent; a builder writes its note at about 80 percent. A successor may run on another account with headroom.

**Review sizes.**

| Size | About | Use it for | Needs |
|---|---|---|---|
| Quick | 8 agents | One spec, one plan section, a fix check | Nothing extra |
| Standard | 25 agents | A release plan or a spec with several pieces | A usage check first |
| Full | 120 agents | A whole-product plan | Matthew's explicit word, a usage check, ideally just after a reset, every stage saved so it can resume |

The lesson behind the table: a review of about 129 agents hit the usage limit twice and had to be resumed. A full review must be able to pause and pick up where it stopped.

## 9. Matthew's week

1. **Read the top of the board.** Say "where are we". One minute.
2. **Answer the questions that fall due.** Each has a default and a date; an unanswered one is built on its default and stays open.
3. **Rule.** Say "Matthew ruled ..." in any chat, or answer a question by its number.
4. **Walk.** Say "what needs me" and test the critical fixes on your own seat. Say "what needs my sign-off" to close the team's passes that hold.
5. **Client yes or no.** Each client release needs your word every time, and the question of whether the PC battery runs too.
6. **Merge what only a person may:** pull requests that change the merge gate's own guards or the client registry.

## 10. Changing this method

By pull request to chalette-dev, with the version and changelog in the same pull request; Matthew merges. A ruling that changes how we build lands here and in `cr1-start/references/` the same day. Ana changes the parts she owns without waiting. Retired text is bannered, not deleted.
