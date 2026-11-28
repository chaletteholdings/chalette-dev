---
name: cr1-board
description: "Use when anyone building Command Room 1 (chaletteholdings/cr1) wants the one-minute state of the build, or a chat is ending and needs a hand-over. Use on 'where are we', 'state board', 'update the board', 'what's on main', 'what's on Internal', 'hand over', 'write the handover', 'I'm near my limit'. Reads and keeps the state board issue on cr1 (main, Internal, client repos by count and version, what a person has tested, what is in flight, questions waiting on Matthew) and writes the hand-over note that ends with the exact line the next chat needs. Does NOT fire on 'start coordinator' or 'set up this computer' (cr1-start), 'what's pending to build' (cr1-desk), 'what needs me' (cr1-test), 'record this ruling' or 'what's gone stale' (cr1-current), 'review this plan' (cr1-review), 'spec R2' (cr1-spec), 'check my context' or 'start the next coordinator' (cr1-handoff), or 'end session' in a Command Room folder (workspace-manager)."
---

# cr1-board: where we are, and the hand-over

Matthew is not technical. He builds Command Room 1 with several chats at once: a coordinator, builders, reviewers and an architect, on two Windows PCs and the Mac mini, on more than one Claude account. Two things kept going wrong. Nobody could say in a minute what was on main, on Internal and on the client repos, or what a person had actually tested. And every time a chat ran out of room, Matthew wrote the next chat's start prompt by hand.

This skill does both jobs, because a hand-over is a board read plus what only the chat knows:

1. **The board.** One issue on cr1, the state board (the version tracking issue), says on one screen what is on main, what is on Internal, where the client repos are by count and version, what a person has tested, what is in flight, and what waits on Matthew. "where are we" reads it and checks it against GitHub. "update the board" brings it up to date.
2. **The hand-over.** When a chat ends, by plan or near its usage limit, it writes a note in the private workroom in one fixed form, and the note ends with the exact line Matthew says in the next fresh chat. He never writes a start prompt again.

The method this sits in, and where the board fits in the loop, is `docs/BUILD_METHOD.md` in this repo. The merge, train and release rules have one home, cr1 `ISSUES.md` section 10; this skill never restates them.

## Who is running this

These skills are shared by the team (the chalette-dev plugin). Work out who is running them in this order and stop at the first answer:

1. **The local profile.** `config/operator.local.json` in this plugin, when present: its `operator` wins (`"m"` is Matthew). Only Matthew keeps one, on his own computer.
2. **The GitHub account.** Run `gh api user --jq .login`. `chaletteholdings` is Matthew; `erick559` is Erick; any other account is another team member, who gets Erick's steps under their own name. Web and phone chats load a fresh copy of the plugin with no local profile, so this is how they know who is there.
3. **The shared default.** `operator` in `config/operator.json` (Erick).

Say who in one line in the first reply ("Running as Matthew, from the GitHub account."), so a wrong guess shows at once. If the person says otherwise, their word stands for the rest of the chat. If none of the three can be read, never assume: say `FATAL: operator profile unreadable` in one line, then ask once, "Matthew, Erick, or someone else on the team?", and go on with the answer.

- **Matthew (`m`):** everything below as written. He confirms what gets filed, decides what is ready to build, merges, and closes an issue on a passing test.
- **Erick, or any other team member:** the same steps, with Matthew's decisions turned into proposals. File it with the label `question` and the line "Proposed by <their name>, Matthew to confirm." (<their name> comes from `gh api user --jq '.name // .login'`.) Never close an issue: post the test result and tag Matthew. Never post a build brief as decided; post it as "Proposed by <their name>, Matthew to confirm."
- Where the text says "Matthew" as the person you are talking to, talk to whoever is running it. Where it cites a ruling ("Matthew, 2026-10-04"), the ruling stands for everyone.

## Which chat this is

The person tells you who is there; the chat's role tells you what it may change.

- **The role.** If this chat was started with cr1-start, it already knows its role (coordinator, builder, reviewer or architect) and its name. If not, ask once: "Which role is this chat: coordinator, builder, reviewer, architect, or none?" A chat with no role can read the board and write a hand-over, and nothing else.
- **This computer.** Read `config/machine.local.json` in this plugin (its shape is in `config/machine.example.json`): which computer this is, the account label, and the workroom folder where hand-overs live. It is never committed. If it is missing, say "This computer is not set up yet: say *set up this computer* (cr1-start)." The board still works without it; only the hand-over needs the workroom.
- **Who edits the board.** The coordinator keeps it, and edits it without asking each time, as routine work. When no coordinator holds the lease, Matthew's own chat may edit it on his yes. Every other chat proposes: it shows what it would change and, on the person's yes, posts that as one comment on the board issue for the coordinator to fold in.
- **The lease.** cr1-start's coordinator takes it and keeps it alive with a beat, in comments; its wording and the rule for when it goes stale are in cr1-start's coordinator notes. Read the newest lease, beat or release comment on the board issue, or on the control issue if the board has none. Never take or release a lease from this skill, except the release step in section 4a.

## How to talk

- Plain English, one screen. No file paths, branch names or code in the answer unless asked; a commit id or a pull request number is fine, because it is the evidence.
- Lead with the answer. Say what each line rests on (a commit, a run, an issue) and when it was read. Mark a guess as a guess.
- A line read live in this chat and a line copied from the board are different things: say which. "Main: v6.N.N, read now" against "Internal: v6.N.N, from the board as of 18:25".
- No pleasantries, no praise.
- No client, personal or money information on GitHub (cr1-scrub rules). In chat with Matthew it is fine; on the board it never is.

## 1. "Where are we" (the one-minute read)

Fires on "where are we", "state board", "what's on main", "what's on Internal".

1. **Read the clock first** (`date`), and use that time in every line you write. Never write a time from memory.
2. **Find the board.** In this order, stop at the first hit:
   - the issue number `docs/BUILD_METHOD.md` names for the state board, if it names one;
   - an open cr1 issue with "State board" in its title: `gh issue list --repo chaletteholdings/cr1 --state open --search "\"State board\" in:title" --json number,title`;
   - an open cr1 issue whose body carries the line "Kept with cr1-board": `gh issue list --repo chaletteholdings/cr1 --state open --search "\"Kept with cr1-board\" in:body" --json number,title`.
   - **the programme tracking issue that carries the state today:** an open cr1 issue labelled `programme` whose title says "tracking issue" and whose body has a `## State` heading: `gh issue list --repo chaletteholdings/cr1 --state open --label programme --search "\"tracking issue\" in:title" --json number,title,updatedAt`, then read each body and keep those with a `## State` heading (other programme issues hold slices and decisions, not the state); if more than one is left, the one updated most recently. (As of 2026-11-27 the coordinator keeps main, Internal, the client repos and the owner questions on such an issue, in its own layout.)
   The first two count only if the body opens with the form's first line ("**State board** · read at ..."). If two qualify, say so in one line, read the one updated most recently, and tell the coordinator to close the other with a pointer. A programme tracking issue counts as it stands: read it in its own layout, say "The board is #<n>, a programme tracking issue, not yet in the board form", and answer from its State section. If none of the three exists, go to section 3. Never file a second board beside an issue that already carries the state.
3. **Read its body** with `gh issue view <n> --repo chaletteholdings/cr1 --json body,updatedAt`.
4. **Check the fast facts live**, because a board can be an hour old. The commands are in `references/board_form.md`, "Where the facts come from". Cheap reads only: main's version and head, the open pull requests, the merges since the last full battery on main, the `needs UAT` and `ready to close` counts. Internal and the client repos are not read live; they change only at a promote, so the board's line stands with its date.
5. **Answer in one screen.** For "where are we" and "state board": the rows of the board's top table (who holds the coordinator lease among them), then in flight, then what waits on Matthew. For "what's on main" or "what's on Internal": that one row, plus what is owed on it. Then, if a live read differs from the board, one line: "Changed since the board was written: <what>. Say *update the board* in the coordinator chat."

Two rules that the answer never bends:

- **Tested means a person's pass.** Only a pass comment in the form of cr1 `ISSUES.md` section 12 counts. A session's reading on a seat, a green check or a battery is not a person's test, and is never reported as one.
- **On main is not the same as reachable.** A feature counts as shipped only when the page control or the caller that reaches it is found. Built code with nothing that calls it goes on the board's "on main but on no press yet" line, and the answer says so. (A release once shipped page writers that no button reached, and its note named them as features.)

## 2. "Update the board"

Fires on "update the board", and in the coordinator after every event in the table in `references/board_form.md` ("When to update"): a release merged, a promote, a person's test result, an answer from Matthew, a new item in flight or parked, and at least once a working day while builders run.

1. **Read the clock** (`date`).
2. **Read the board fresh** (`gh issue view <n> --json body,updatedAt`) and keep its `updatedAt`.
3. **Read the live facts** from the list in `references/board_form.md`. For Internal and the client repos, take the promote's own output (the Internal commit, the Mac battery run, the fleet check count) from the promote's note on its issues or from the hand-over that recorded it.
4. **Build the new body** from the form in `references/board_form.md`. If the board is a programme tracking issue not yet in the form, change only the lines its State section already has, in its own layout, and ask Matthew once whether to put the form's top table at the head of that issue, keeping everything below it. Never reshape a programme issue's other sections without his yes. It must fit one screen: at most six lines in flight, five questions, three next-up lines. Move every row that closed into the collapsed "Done" block at the foot, newest first. Longer detail belongs on a programme's own tracking issue, linked from the board, never copied into it.
5. **Check every line against the rules** in `references/board_form.md`: each line names its evidence; owner questions show their default and are never shown as decided; a coordinator decision is marked reversible and never listed as an owner ruling; client repos by count and version only; no workroom path, session id or folder name.
6. **Scrub** the whole body with cr1-scrub. If it replaces anything, say what kind ("one first name replaced"), never the text.
7. **Re-read the board right before writing.** If its `updatedAt` moved since step 2, someone else edited it: fold their change in, never overwrite it.
8. **Write it.** Save the body to a scratch file outside every repo and run `gh issue edit <n> --repo chaletteholdings/cr1 --body-file <file>`. A chat that is not the coordinator posts its change as a comment instead (see "Which chat this is").
9. **Read it back** (`gh issue view <n> --json body`) and confirm the first line carries the new time. Then say in one line what changed.

## 3. No board yet

If none of the three in section 1 step 2 exists, say exactly: "There is no state board issue on cr1 yet." Then offer to draft one. A programme tracking issue with a State section is a board; this section never runs while one is open.

- **Draft only.** Build the body from the form with live reads, as in section 2 steps 1 to 6, and save it in the workroom as `state_board_draft_<YYYY-MM-DD>.md`. Show it in the chat. In any chat that is not the coordinator, stop there and say: "The coordinator files it, on Matthew's word."
- **The coordinator files it,** and only after Matthew's yes on the draft: `gh issue create --repo chaletteholdings/cr1 --title "[Process] State board: main, Internal, client repos, tests, in flight" --body-file <draft>`, read back the number it prints, then one pointer line on the control issue and on any programme tracking issue it replaces as the one place for versions. If `docs/BUILD_METHOD.md` should name the number, say so to Matthew; that change goes to this repo by pull request.
- Until it is filed, "where are we" answers from live reads only, and says so in its first line.

## 4. "Hand over"

Fires on "hand over", "write the handover", "I'm near my limit".

### 4a. Stop safely first

1. **Read the clock** (`date`) and **read usage**, if this chat has a usage tool (in the desktop app, `get_usage`): the five-hour window and the week, with reset times. Say the figures in one line. If there is no tool, say so, and if Matthew is there ask him to glance at it; write what he says, or "not read". On "I'm near my limit", follow the pacing table in `docs/BUILD_METHOD.md`: start nothing new, and let only what that table allows run to its end.
2. **Leave nothing unpushed that is worth keeping.** Commit and push it. Read the commit's and the push's own output, then read the sha back (`git rev-parse HEAD`, or `git ls-remote origin <branch>`). Only then write a sha into the note. Never in the same step as the push: two wrong shas were sent in one day that way.
3. **Never end the turn while a check is running** without saying what it waits on and how the next chat picks it up. A chat that ends its turn waiting for a battery does not wake when the battery finishes.
4. **If this is the coordinator:** ask each builder and reviewer to push and report its head by a stated time, read from its own push output, and to start nothing new. Wait for the answers. A chat that does not answer goes in the roster as "not answered; last known head `<sha>` at <time>". Then update the board (section 2), so the note can point at a fresh board. After the note is saved, post the lease's release comment in cr1-start's wording, so the next coordinator does not wait on a stale lease, unless Matthew says this chat keeps running.

### 4b. Write the note

Write it in the workroom, in the form in `references/handover_form.md`, as `handovers/<YYYY-MM-DD>_<HHMM>_<role>[_<name>].md` inside the workroom folder (the time is the clock's, Pacific). cr1-start reads the newest note for the role it starts.

- **Every section is filled.** A section with nothing in it says "None." It is never dropped, so the next chat knows it was checked.
- **One note, kept in place.** If the chat keeps going after the first hand-over, update the same file and its "Last updated" line, and at each milestone add a dated Update under the form's "Updates" heading (cr1-handoff runs this from about 70 percent context); never append a second "Next", a second start line or a second hand-over. Mark it FINAL when the chat stops.
- **Name the rulings file** by its file name in the workroom; cr1-start reads the rulings file the hand-over names.
- **Rulings made today are quoted, not summarised,** with the time and who said them, and the note says whether each is already recorded with cr1-current. A reviewer or builder who reads only the rulings file's front page misses a ruling made an hour ago; this is where it reaches them.
- **Recipes the next chat will need** (how a release is cut, how a train is checked, a script this chat wrote) are named with where they live, so the next chat does not rebuild them.
- **Lessons are one line each,** and say where else they were written (the release checklist, the issue, a finding through cr1-current), or "not yet".
- **The workroom is private, so session ids and computer names belong here.** Client, personal and money information still stays out, because lines from a hand-over get copied into GitHub comments.

### 4c. End with the start line

The note's last section, and the last thing said in the chat, is the exact line for the next fresh chat:

```
Open a fresh chat on <computer>, signed in as <account label>, in the cr1 folder, and say:
start coordinator
```

The phrases are cr1-start's: `start coordinator`, `start builder <name>`, `start reviewer for PR #<n>`, `start architect`. If several chats must be reopened, give one line each, coordinator first. Then add one line with the note's file name and written time, because a synced folder can lag between computers: the next chat checks it has this copy, not an older one.

If the workroom cannot be found or written, put the whole note in the chat as text so nothing is lost, and say where it should be saved.

## Never

- Edit the board from a chat that is not the coordinator, unless no coordinator holds the lease and Matthew says yes.
- Name a client, a client repo, a person outside the team or an amount on the board or in a hand-over. Client repos by count and version only.
- Call something tested without a person's pass, or a feature shipped without the control or caller that reaches it.
- Write a sha or a time you did not read in this chat.
- Present a question waiting on Matthew as decided, or list a coordinator decision as an owner ruling.
- Put a workroom path, a session id or a hand-over's contents on GitHub. Name a hand-over by its file name only.
- Merge, promote, build, close an issue or change a version. This skill only reads and records.
- Write a hand-over into this repo or into cr1. It lives in the workroom.

## Glossary

- **State board:** the one cr1 issue that says where the build is. Its body is the form in `references/board_form.md`.
- **Control issue:** the cr1 issue with the work list and the claims (`docs/trains/THREE_COMPUTER_PLAYBOOK.md`). The board shows what is in flight; the control issue holds the queue.
- **Lease:** the coordinator's claim to be the one coordinator, kept alive by a beat, in comments (cr1-start's). The board shows who holds it.
- **Test queue:** the pinned cr1 issue a workflow rewrites every morning from the labels. The board carries its counts and a link, never a copy of the list.
- **Internal:** the owner's own internal repo, which gets every release first. Clients get a release only on Matthew's word.
- **Workroom:** the private folder, named in `config/machine.local.json`, where hand-overs, rulings and drafts live. Never in any repo.
- **Hand-over:** the note a chat leaves for the next one, in the form in `references/handover_form.md`, ending with the start line.

Uses: GitHub issues on chaletteholdings/cr1 (read; the board's body or a comment; filing the board, by the coordinator on Matthew's word), `config/machine.local.json`, the workroom folder, cr1-scrub; hands off to cr1-start (the start line), cr1-current (rulings and lessons to record) and cr1-test (what waits on a test).
