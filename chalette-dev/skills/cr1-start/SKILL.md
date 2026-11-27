---
name: cr1-start
description: "Use when Matthew opens a fresh chat to take one role in building Command Room 1 (chaletteholdings/cr1), so no start prompt is written by hand, or to set up or check a computer for that work. Use on 'start coordinator', 'start builder' (optionally with a name), 'start reviewer for PR #N', 'start architect', 'set up this computer', 'what can this computer run'. Reads this computer's own file, checks usage, git, the latest hand-over and the state board, then says in a few lines what it picks up. Does NOT fire on 'where are we', 'hand over' or 'I'm near my limit' (cr1-board), 'review this plan' or 'adversarial review of' (cr1-review), 'spec R2' (cr1-spec), 'record this ruling' (cr1-current), 'what's pending to build' (cr1-desk), 'what needs me' (cr1-test), or 'build #N' in Claude Code (cr1-build)."
---

# cr1-start: one phrase starts a role

Matthew builds Command Room 1 with several Claude chats at once, each in one role: a coordinator, builders, reviewers and an architect, spread over two Windows PCs (office and home) and the Mac mini, on two Claude accounts. Until this skill he wrote each chat's start prompt by hand. Now he opens a fresh chat and says one line, for example "start coordinator". This skill works out which computer it is on, checks the ground, reads where the last chat left off, tells him in a few lines what it is picking up, and then follows that role's standing instructions.

The method every role works inside is `docs/BUILD_METHOD.md` in the chalette-dev clone: the roles, the loop from ruling to release, the artifacts, the standing rules and how knowledge stays current. This skill does not restate it. It starts one role inside it.

Repository: `chaletteholdings/cr1`, branch `main`. The merge, train and release rules have one home, cr1 `ISSUES.md` section 10; every role reads them there.

## Who is running this

These skills are shared by the team (the chalette-dev plugin). Work out who is running them in this order and stop at the first answer:

1. **The local profile.** `config/operator.local.json` in this plugin, when present: its `operator` wins (`"m"` is Matthew). Only Matthew keeps one, on his own computer.
2. **The GitHub account.** Run `gh api user --jq .login`. `chaletteholdings` is Matthew; `erick559` is Erick; any other account is another team member, who gets Erick's steps under their own name. Web and phone chats load a fresh copy of the plugin with no local profile, so this is how they know who is there.
3. **The shared default.** `operator` in `config/operator.json` (Erick).

Say who in one line in the first reply ("Running as Matthew, from the GitHub account."), so a wrong guess shows at once. If the person says otherwise, their word stands for the rest of the chat. If none of the three can be read, never assume: say `FATAL: operator profile unreadable` in one line, then ask once, "Matthew, Erick, or someone else on the team?", and go on with the answer.

- **Matthew (`m`):** everything below as written. He confirms what gets filed, decides what is ready to build, merges, and closes an issue on a passing test.
- **Erick, or any other team member:** the same steps, with Matthew's decisions turned into proposals. File it with the label `question` and the line "Proposed by <their name>, Matthew to confirm." (<their name> comes from `gh api user --jq '.name // .login'`.) Never close an issue: post the test result and tag Matthew. Never post a build brief as decided; post it as "Proposed by <their name>, Matthew to confirm."
- Where the text says "Matthew" as the person you are talking to, talk to whoever is running it. Where it cites a ruling ("Matthew, 2026-10-04"), the ruling stands for everyone.

## Who may start which role

- **Matthew:** any role, on any computer whose file allows it. His word in the chat ("start builder here anyway") overrides the file for that chat only.
- **Ana** (owns the Mac, the battery, the quick check and the dev toolkit): "set up this computer" and "what can this computer run" on any computer she looks after, and "start reviewer" for test and toolkit pull requests.
- **Erick, or anyone else on the team:** "set up this computer", "what can this computer run" and "start reviewer for PR #N". A review they run is a proposal for Matthew. A coordinator, builder or architect chat is opened on Matthew's word only: say so in one line and stop.

## What you can say

| Say | What happens |
|---|---|
| "start coordinator" | The one chat that hands out work, starts reviewers, runs trains and releases, and merges. Takes the lease. Never builds. Instructions: `references/coordinator.md`. |
| "start builder", "start builder office-2" | A chat that builds pieces, tests them and hands them to the coordinator. Never merges. With no name, it takes the next free name for this computer. Instructions: `references/builder.md`. |
| "start reviewer for PR #N" | A fresh reader for one piece, one round: a code review, a fix check, a paper check of a one-page rule, or a combined review of a train. Never fixes, never merges. Instructions: `references/reviewer.md`. |
| "start architect" | The session that understands the whole product, writes the decision sheet, the specs and the build plan, and hands the coordinator a cover brief on Matthew's word. Never merges, releases or messages builders on its own. Instructions: `references/architect.md`. |
| "set up this computer" | At most five plain questions, then writes this computer's own file. |
| "what can this computer run" | A few lines: which roles this computer allows, what is ready, what is missing, and what to say next. |

A reviewer here is one fresh reader of one piece. The many-agent adversarial review of a plan or spec, with its quick, standard and full sizes, is cr1-review.

## This computer's file

Each computer keeps one small file that says what it is. It holds private values (folder paths, account labels), so it is never committed.

- **Where:** `chalette-dev/config/machine.local.json` inside the chalette-dev clone on this computer (by default `~/repos/chalette-dev`, the place cr1's commit guard already looks). Look first beside this plugin's own `config/` folder, then in the clone. "set up this computer" writes it in the clone, because an installed plugin copy can be replaced on update.
- **Never committed.** The repo's `.gitignore` lists it and a test fails if it is tracked. The committed `chalette-dev/config/machine.example.json` shows the shape with placeholder values.
- **What it holds:**

```json
{
  "computer": "office-pc",
  "account": "work",
  "roles": ["coordinator", "builder", "reviewer"],
  "cr1_clone": "~/repos/cr1-canonical",
  "chalette_dev_clone": "~/repos/chalette-dev",
  "workroom": "<the private folder where hand-over notes and rulings live>",
  "test_slot": "office-pc"
}
```

| Key | Means |
|---|---|
| `computer` | Which computer this is: a short name such as `office-pc`, `home-pc` or `mac-mini`. Used in leases, claims and builder names. |
| `account` | A label for the Claude account chats here usually run on, such as `work` or `first`. A label only, never an email address. One computer can run chats on more than one account: the start line or Matthew's word names another for that chat. |
| `roles` | The roles that may start here: any of `coordinator`, `builder`, `reviewer`, `architect`. |
| `cr1_clone` | The local clone of cr1 that builds and reads happen in. Never the installed plugin copy under `~/.claude/plugins/`. |
| `chalette_dev_clone` | The local clone of this toolkit, where `docs/BUILD_METHOD.md` is read from. |
| `workroom` | The private folder for hand-over notes, rulings, briefs, review notes and logs. It is never inside a git clone and nothing in it is ever posted. |
| `test_slot` | The name of this computer's one test lane. Every chat on the computer shares it: one battery or heavy suite at a time. `none` on a computer that runs no local tests (the Mac's own account, since the Mac checks pull requests for everyone). |

If the file cannot be read, never guess the computer. Say "This computer has no setup file. Say *set up this computer*." and stop.

## Set up this computer

Fires on "set up this computer". At most five questions, one at a time, multiple choice where possible, so nothing has to be written from scratch.

**First, check quietly (no questions):**

- That git will ignore the file: in the chalette-dev clone, `git check-ignore -q chalette-dev/config/machine.local.json`. If it is not ignored, stop and say so: the file would be committed. Do not write it.
- What is already here: the operating system; `gh auth status` and the account it is signed in as; whether Python 3.12 can be called directly (`py -3.12` on Windows, `python3.12` elsewhere); whether `~/repos/cr1-canonical` and `~/repos/chalette-dev` exist and are git clones of the right repositories (`git remote get-url origin`).
- If a file already exists, read it and offer to keep each answer as it is.

**Then ask:**

```
Q1 of 5. Which computer is this?
  A: the office PC   B: the home PC   C: the Mac mini   Or give it a short name.
Q2 of 5. Which Claude account is this chat on? A label only, never an email.
  A: work   B: first   Or another short label.
Q3 of 5. Which roles may start here?
  A (recommended for <computer>): <default>   B: all four   Or name them.
Q4 of 5. Where is the workroom, the private folder for hand-over notes and rulings?
  Give the path. It must not be inside a git clone.
Q5 of 5. Here is the file I will write. Write it?
  <the file, every line>   Yes, or say which line to change.
```

- **Q3 defaults:** a Windows PC: `coordinator`, `builder`, `reviewer`. The Mac mini: `architect`, `reviewer` (the Mac checks every pull request and never builds or merges, so a reviewer there reads and does not run suites).
- **Q4:** check the folder exists and that `git -C <folder> rev-parse` fails (it is not inside a clone). If either fails, say why and ask again.
- **Q5:** the clone paths and the test slot are filled in from the quiet check (the test slot is the computer's name on a PC, `none` on the Mac). If a clone was not found, the line says so and asks for its path or "none" in the same question.

**Write it:** UTF-8 JSON, no other keys. Read it back, run `git status --short` in the clone and confirm the file does not show. Then one line: "This computer is set up. In a fresh chat, say *start <first role>*."

## What can this computer run

Fires on "what can this computer run". Read the file, check, and answer in a few lines, one per point:

```
This is office-pc, work account. Roles here: coordinator, builder, reviewer.
Tools: git ok; gh signed in as <account>; Python 3.12 ok; the scrub hook is on in the cr1 clone.
cr1 clone: on main, clean, 0 behind origin/main. chalette-dev clone: on main, clean.
Test slot office-pc: free (no battery running).
Usage: 5-hour window 34 percent, resets 01:20; week 12 percent.
Coordinator: lease held by home-pc, last beat 13:10 PT. A second coordinator here would wait.
Say: "start builder" or "start reviewer for PR #N".
```

- **The scrub hook:** in the cr1 clone, `git config core.hooksPath` is set and `git config scrub.book` names a folder. Without it, client names are not caught before a commit: say so first.
- **The test slot:** busy if a `run_all.py` process is running on this computer. A lock file alone can be stale.
- **Usage:** from the usage tool if this app has one; otherwise say there is no tool here.
- **The lease:** the lease comment on the state board issue, or on the control issue if the board has none. If it cannot be read, say so.

## Starting a role

Fires on "start coordinator", "start builder" (with or without a name), "start reviewer for PR #N", "start architect". Do these in order, then follow the role's reference file for the rest of the chat.

1. **This computer's file.** Read it. If it is missing, stop as above. If the role is not in `roles`, say which roles this computer allows and stop, unless Matthew says to start it anyway.
2. **The clock.** Run `date` and `date -u`. Every time written into a note, comment, lease or hand-over comes from the clock, with its zone. Never a time from memory or from a file's own timestamp.
3. **Usage.** If a usage tool exists (in the desktop app, `get_usage`), read the 5-hour window and the week, with reset times. Compare them with the usage limits in force on the rulings page. If a limit applies, say what it allows and start only that. If there is no tool, say so in one line and ask Matthew for the figure when a limit may matter (a coordinator, or a full review).
4. **The toolkit, current.** In the chalette-dev clone: if it is on `main` and clean, `git pull --ff-only`; otherwise say why not and go on with what is there. Read `docs/BUILD_METHOD.md`.
5. **Git.** In the cr1 clone: `git fetch`, the branch, clean or not, ahead or behind `origin/main`, and the number of worktrees. Main's head (short sha) and its version (from `command-room/.claude-plugin/plugin.json` on `origin/main`). `gh auth status`: which account.
6. **The latest hand-over.** In the workroom's `handovers/` folder, the newest note for this role (and this name, for a builder or reviewer), or the coordinator's when this role has none of its own. cr1-board writes them in a standard form, named `<YYYY-MM-DD>_<HHMM>_<role>[_<name>].md` so they sort by time: what shipped, what is in flight in order, what is parked, the chats by computer and account, the lessons, and a last section with the start phrase. Choose by name, then check the note's own "Last updated" line, not the file time. Read it whole. If the workroom has no `handovers/` folder yet (notes written before cr1-board existed sit elsewhere), take the newest file anywhere in the workroom whose name contains `handover` or `handoff` for this role, by its own "Last updated" or final section, and say that it came from the older layout. If it is missing, older than the state board's newest entry, or two notes disagree, say so: the workroom syncs between computers and a note written on one may not have arrived on the other.
7. **The rulings in force.** The rulings file the hand-over names, or else the file in the workroom with the numbered entries and an "In force now" page at its top (cr1-current keeps it). Read that page, then every ruling made today or after the hand-over's time (if the file has no "In force now" page yet, read its newest 40 entries instead, say the page is missing, and offer cr1-current's "record this ruling" to start it), and the hand-over's own list of today's rulings: a ruling made after the last hand-over is the one most often missed. If the workroom holds a second copy of the rulings file with a computer's name added (a sync conflict copy), say so and have it merged with cr1-current before relying on either. A ruling is read from the file, never from memory or from this skill.
8. **The state board.** The version tracking issue on cr1 that cr1-board keeps: what is on main and on Internal, how many client repos are on which version (counts, no names), what a person has tested, what is in flight, open owner questions, and the coordinator lease. Say "where are we" for the full board.
9. **The role's own first step**, from its reference file: the coordinator checks and takes the lease; a builder finds its name and its job; a reviewer reads its pull request; the architect reads the decision sheet and the pack.
10. **Say what it picks up**, in a few lines, then start:

```
Running as Matthew, from the GitHub account. Coordinator on office-pc, work account, 21:40 Pacific.
Usage: 5-hour 34 percent (resets 01:20), week 12 percent. Limits in force allow <n> builders, <n> reviewers (ruling <number>).
cr1: main at <sha> (v<version>); Internal on v<version>. Clone clean on main.
Picked up from: the coordinator hand-over of <date> <time>. Next in order: <one line>.
Waiting on you: <n> questions. Say "where are we" for them.
First: <the one thing this chat does now>.
```

Every number in that block is read in this chat, not carried from the hand-over. If something could not be read, the line says "could not read" and why.

When the chat is near its limit, or the role is done or moving to another computer, say "hand over": cr1-board writes the note and ends it with the exact start line the next chat needs, so Matthew never writes a prompt.

## Standing rules for every role

- **No client data on GitHub, ever.** No client, prospect, family or other real person outside the team, no money figure, no email address, no private path and no session id in any issue, comment, pull request, commit or file in a repo. Run cr1-scrub on everything posted. Sample names only.
- **Synthetic files only.** Builders, reviewers and checkers generate every probe file themselves. Never read, list or copy a real owner document, even as a temporary copy.
- **Private things stay private.** Session ids, folder paths and account details live in the workroom and this computer's file. They are never posted and never written into chalette-dev or cr1.
- **One coordinator at a time.** It holds the lease. A second coordinator opened by mistake sees the lease and waits for Matthew to say which one stays.
- **One merger.** Only the coordinator merges, or adds the review line that lets the auto-merge gate merge. Builders and reviewers never do.
- **Builders wait through long checks.** A builder never ends its turn while a check it needs is running: it waits, or says what it is waiting on. A finished check does not wake a sleeping chat.
- **A sha is reported only after reading the push output.** Commit, push, read both outputs, then read the sha back from git, and only then send it, in a later step than the push.
- **Never guess a ruling.** A question that is Matthew's goes to him with a default; the work moves to the next item meanwhile.
- **A client fan-out only on Matthew's word,** every time. Promotes to CommandRoomInternal follow the rulings in force.
- **Numbers come from their one home.** Builder and reviewer counts and usage limits are read from the rulings page; merge and release gates from cr1 `ISSUES.md` section 10. Never from memory, a hand-over's summary, or this skill.
- **Never** edit the installed plugin copy under `~/.claude/plugins/`; change system or security settings, permission modes or a computer's runners; or touch the Mac, the battery, the quick check or the dev toolkit's design (those are Ana's; send her a note).

## When something is missing

- **No GitHub access** (a web or phone chat with no `gh`): the roles cannot start. Say so in one line: use the desktop app or Claude Code on the computer.
- **No hand-over:** start from the state board alone, and say what is unknown.
- **No state board found:** say so, and ask Matthew which issue it is. Do not create one; cr1-board does that on his word.
- **A lease held elsewhere:** the coordinator stops and asks Matthew. Other roles carry on and report to the coordinator that holds it.
- **A tool failed** (git, gh, Python 3.12, the scrub hook): stop that role and say exactly what failed and the one command that fixes it, if there is one.

## Never

- Write a start prompt for Matthew to paste. The start phrase is the prompt; the hand-over carries the rest.
- Commit `machine.local.json`, or copy any value from it into a repo.
- Start a role this computer's file does not allow without Matthew's word.
- Take a lease while another coordinator's lease is fresh.
- Present a number, a ruling or a version as current without reading it in this chat.

## Words used here

- **Lease:** the coordinator's claim to be the one coordinator, one comment on the state board, with a beat that shows it is alive.
- **Hand-over:** the note a chat leaves for the next one in the workroom, ending with the start phrase.
- **Workroom:** the private folder where hand-overs, rulings, briefs and review notes live.
- **State board:** the one issue on cr1 that says where the build stands.
- **Test slot:** a computer's one lane for tests; every chat on it shares the lane.
- **Gate 9:** the two access-layer suites (ORCH1 and ACCESS1) that run on a Windows PC before a change to the access layer merges (cr1 `ISSUES.md` section 10).
- **Train:** reviewed pieces merged together into one branch and one pull request.
- **Internal:** CommandRoomInternal, Matthew's own seat, which gets every release first.

Uses: this computer's `machine.local.json`; `docs/BUILD_METHOD.md`; the workroom's hand-overs and rulings; the state board (cr1-board); cr1 `ISSUES.md` section 10; cr1-scrub before any post; hands each role to its file in `references/`.
