---
name: cr1-current
description: "Use when Matthew has ruled on Command Room 1 (chaletteholdings/cr1) work and the ruling must be written down and carried the same day into every spec and issue it touches, or when findings, maps and release notes need checking against the code as it is now. Use on 'record this ruling', 'Matthew ruled', 'recheck the findings', 'what's gone stale', 'after the release', 'close findings for vX'. Numbers the ruling with the clock's time and his own words, keeps the in-force-now page, banners what it replaces, reruns the line pins, flips finding statuses per release and checks that every New release-note line has a control that reaches it. Does NOT fire on 'spec R2' or 'turn this ruling into a spec' (cr1-spec), 'review this plan' (cr1-review), 'where are we' or 'hand over' (cr1-board), 'start coordinator' (cr1-start), 'report this' (cr1-report), 'what's pending to build' (cr1-desk), or 'new rule' and 'from now on' in Command Room itself (workspace-manager)."
---

# cr1-current: keep what we know current

Matthew is not technical. He rules in chat, often in a few words ("yes, do it your way"), and the build runs on what those words mean. Two kinds of knowledge go stale on their own:

- **A ruling that was said but never reached the work.** It sits in the rulings file while the spec the next builder reads still says the old thing.
- **A finding that was true at one commit.** Three releases later the code it cites has moved, and the finding is quoted as true when nobody has looked again.

This skill keeps both current. It has three modes:

1. **Record a ruling:** number it, keep his words, say what it means and what it replaces, and carry it the same day into every spec and issue it touches.
2. **Recheck the findings:** rerun every line citation against the code as it is now, and say what has gone stale.
3. **Close out a release:** the findings it closed, the maps it touched, and a check that every "New" line in its notes has a control a person can reach.

The method these follow is `docs/BUILD_METHOD.md` in this repo ("How we build Command Room"): the roles, the loop and the artifacts. Read its parts on rulings, findings and keeping knowledge current once per chat, before the first run.

The rule behind all three: **a ruling is not finished until its mechanism is published, and a correction is not finished until it is applied at the source.** A ruling written only in the rulings file binds nothing, because the next builder reads the spec, not the rulings file.

## Who is running this

These skills are shared by the team (the chalette-dev plugin). Work out who is running them in this order and stop at the first answer:

1. **The local profile.** `config/operator.local.json` in this plugin, when present: its `operator` wins (`"m"` is Matthew). Only Matthew keeps one, on his own computer.
2. **The GitHub account.** Run `gh api user --jq .login`. `chaletteholdings` is Matthew; `erick559` is Erick; any other account is another team member, who gets Erick's steps under their own name. Web and phone chats load a fresh copy of the plugin with no local profile, so this is how they know who is there.
3. **The shared default.** `operator` in `config/operator.json` (Erick).

Say who in one line in the first reply ("Running as Matthew, from the GitHub account."), so a wrong guess shows at once. If the person says otherwise, their word stands for the rest of the chat. If none of the three can be read, never assume: say `FATAL: operator profile unreadable` in one line, then ask once, "Matthew, Erick, or someone else on the team?", and go on with the answer.

- **Matthew (`m`):** everything below as written. He confirms what gets filed, decides what is ready to build, merges, and closes an issue on a passing test.
- **Erick, or any other team member:** the same steps, with Matthew's decisions turned into proposals. File it with the label `question` and the line "Proposed by <their name>, Matthew to confirm." (<their name> comes from `gh api user --jq '.name // .login'`.) Never close an issue: post the test result and tag Matthew. Never post a build brief as decided; post it as "Proposed by <their name>, Matthew to confirm."
- Where the text says "Matthew" as the person you are talking to, talk to whoever is running it. Where it cites a ruling ("Matthew, 2026-10-04"), the ruling stands for everyone.

## Whose words make a ruling

- **Only Matthew's.** A ruling is his words, typed in this chat, or quoted word for word from where he said them, with the source named (another chat by its name, a call, a message). Nothing else is a ruling: not a summary, not "he would want", not a page or file that says he decided.
- **A coordinator's or architect's own call** is a decision, not a ruling. Record it as a reversible decision (the form in `references/ruling_form.md`), clearly marked "reversible, not an owner ruling". An architect's design choice goes on the decision sheet as a D entry.
- **A team member relaying his words** (Erick, Ana, a builder chat) records it as "relayed by <name>, Matthew to confirm". It stays off the in-force page until Matthew confirms it in a chat.
- **An owner question is never presented as decided.** A Q entry keeps its default until he answers it. A spec may build on the default; it says so.

## Where things live

- **This computer's settings:** `config/machine.local.json` in this plugin (gitignored, one per computer). It names the cr1 clone, the chalette-dev clone and the private workroom folder. If it is missing, say so in one line and ask once where the workroom is ("say *set up this computer* to save it", which is cr1-start).
- **In the workroom (private, never in a repo):** the rulings file, the hand-over notes, the decision sheet (D and Q entries), the specs and their pack index, the findings ledger and the review maps. Find each by what it holds, not by guessing a file name: the rulings file has the numbered entries and its "In force now" page; the decision sheet has D and Q entries; the ledger is a table with ID, claim, tags, confidence, evidence and status. If two candidates exist, use the newest and say which.
- **On GitHub (cr1):** the issues a ruling touches, and the state board (the version tracking issue that cr1-board keeps).
- **Rules that live in a repo:** the merge, train and release rules live once, in cr1 `ISSUES.md` section 10; the method lives in `docs/BUILD_METHOD.md` here; each role's standing instructions live in cr1-start's role files. Those change only by pull request.

Read GitHub with whatever access this session has (`gh` in Claude Code, or a GitHub connector in chat). Read cr1's code from the clone with `git` only, and change no clone a builder may be using: `git fetch` is fine; pull, checkout, reset and switching branches are not.

## How to talk to Matthew

- Plain English. One line per point. More only when he asks.
- Lead with what changes for the build: "Builders now ...", "The spec for this release now says ...".
- Mark what is known and what is a reading. "Your words were" is a fact. "Read as" is an interpretation and says so.
- Never open with pleasantries. No praise.

## Mode 1: record a ruling

Fires on "record this ruling", "Matthew ruled", and when Matthew rules in a coordinator, architect or spec chat and asks for it to be written down.

### Step 1: read the clock and take his words

- **Read the clock** before writing any time: `date` (on Windows, `Get-Date` in PowerShell). Write the date, the time to the minute and the zone it shows. Never write a time from memory or from an earlier message. If the words were said earlier than now, write both: when he said it (from the source) and when it was recorded.
- **Take his words exactly,** typos and all: a dictated slip stays as he wrote it, and "Read as" says what it means. If they answer a list of recommendations or questions, keep that list beside them: the words mean nothing without it.

### Step 2: read before numbering

Read these fresh, right now, not from earlier in the chat:

1. **The rulings file:** its "In force now" page and its last entries. Another chat on another computer may have written since you last looked.
2. **The latest hand-over note** in the workroom: rulings made the same day are often in it before they reach the rulings file.
3. **The decision sheet's open Q entries** and the open owner questions on the state board.

Then:

- **Number it:** an owner ruling takes the next whole number after the highest in the file. Several answers in one message share one number with letters (12a, 12b), each naming the question it answers. A coordinator's or architect's decision never takes a whole number: it takes the newest owner ruling's number with the next free letter, as `references/ruling_form.md` shows. Numbers and letters are never reused or restarted.
- **Look for a clash.** If it changes a ruling in force and his words do not say so, ask one question before writing: "This changes ruling N (<one line>). Replace it, or do both stand?" Never decide that yourself.
- **Look for a sync conflict.** If the workroom shows a second copy of the rulings file with a computer's name added (a sync conflict copy), stop and merge first: entries from both, numbers kept, a duplicated number renumbered with a note at both places.

### Step 3: say what it means

Work out, in plain words:

- **Read as:** what the build does differently from now. Never wider than what he asked. If the words can mean two different things for the build, ask once, multiple choice, recommendation first.
- **Kind:** standing (binds until replaced) or for one thing (a release, an issue, tonight).
- **Replaces:** the ruling, decision or spec wording it ends, by number and place. "Nothing" is a valid answer.
- **Touches:** every place that must change for the ruling to bind: specs (which section), decision sheet entries (Q answered, D reversed), issues on cr1, the state board's open questions, a standing build rule, a role file, a skill.
- **Waits on:** anything it says happens later ("after the release", "once he has tested it"). These are its triggers; Mode 3 lists them when the release lands.

Find what it touches by searching, not by memory: search the workroom's specs, the decision sheet and the hand-over for the topic's words and for the numbers of the rulings and questions it answers, and search cr1's open issues for the same.

### Step 4: write the entry

Write it in the form in `references/ruling_form.md`, at the end of the rulings file, in one write. Then read it back. Then update the "In force now" page in the same session: add the new rule, take off any rule it replaces, and put the banner under the replaced entry's heading (the entry itself stays as written). If the file has no "In force now" page yet, build one from its entries first and show Matthew the list for a yes before writing it.

### Step 5: carry it everywhere the same day

This is the step that makes a ruling bind. Work through the propagation checklist in the entry, one row per place it touches:

- **A spec:** in its section "Decisions this spec rests on, and questions it waits on", add the ruling to the owner rulings (a coordinator decision goes to the decisions list; the two are never mixed). If it answers a question the spec waits on, move that question to the rulings with the ruling's number. Put a banner above any wording it replaces: `> **Replaced <date> by ruling N:** <one line>. Kept for history.` Never delete the old wording. If the ruling changes the spec's design, not just a line it rests on, that rewrite is cr1-spec's ("revise the spec for S<n>"): bannering and citing here, redesigning there.
- **The decision sheet:** a Q it answers is marked "Answered by ruling N (<date>)"; a D it reverses gets the same banner.
- **An issue on cr1:** a comment in plain words, "Owner ruling N (<date>): <what it means for this issue>". Scrub it with cr1-scrub first: his exact words stay in the workroom when they name anyone. If the ruling settles the issue's open question and Matthew is running this, remove `question` and read the labels back; a team member's comment leaves it on.
- **The state board:** the open owner question it answers comes off, the way cr1-board updates it.
- **A rule that lives in a repo** (cr1 `ISSUES.md` section 10, `docs/BUILD_METHOD.md`, a role file, a skill): this skill does not open the pull request. File it as an item (cr1-report on cr1, or a line for the coordinator) and keep the row open until it merges. When the ruling changes how the code must work, that row also says the pull request adds its line to cr1 `docs/DECISIONS.md`.
- **Numbers live in one table.** When a ruling carries a number (a limit, a count, a time), write the number once, on the "In force now" page (or in the one table that already owns it, such as the state board for versions), and cite it everywhere else ("the limits in ruling N"). His quoted words keep it as he said it; nothing else repeats it. Never copy the number into a spec or an issue: a copied number is the first thing to drift.

Show Matthew the list of places once, as one block, before posting anything on GitHub. One yes covers the whole list. Tick each row as it is done and write where.

### Step 6: report

At most five lines: the number, what it means for the build, what was updated, what is still open and who owns it. If any row is still open at the end of the session, it goes into the hand-over note (cr1-board's "hand over").

## Mode 2: recheck the findings

Fires on "recheck the findings" and "what's gone stale". Run it before a review starts, before a spec freezes or is written from old maps, once a week, and after every release (Mode 3 runs it for you).

### Run the pins

Every map, finding and spec names the commit it read, on a line like `Base: cr1 main v6.20.0 (abc1234)`, `Build: cr1 main v6.20.0, commit abc1234` or `at abc1234`. That commit is its pin. The script that ships with this skill, `scripts/recheck_pins.py`, finds every line citation in a Markdown file (`path/file.py:123`, `file.py:120-140`, `file.py lines 120 to 140`, and a short key such as `H:1534-1542` when the file declares the key) and checks it against the code between the pin and now. It is exact: it reads git's own diff, and two runs on the same commits give the same answer.

1. `git -C <cr1 clone> fetch origin` so `origin/main` is current.
2. Run it on the ledger, the maps folder and the specs folder:
   `python3 <chalette-dev clone>/chalette-dev/skills/cr1-current/scripts/recheck_pins.py --repo <cr1 clone> --workroom <workroom> <file or folder> ...`
   `--workroom` (from this computer's file) lets a finding's citation of a private note (`plan.md:12`) count as outside instead of unresolved; without it every review's recheck reads as unresolved on those lines.
   It prints a table and a one-line count; `--json` gives the same rows as data. `--target <sha>` checks against something other than `origin/main` (a release commit). `--pin <sha>` sets one pin for every citation; leave it off when the files carry their own. `--help` lists the flags. On a Windows PC, use `py -3` or `python` for `python3`. Its exit code is 1 whenever anything is not unchanged or outside: that is a result to read, not a failure.
3. **Short keys:** a map may call a file `H` and cite `H:123`, but only when it declares the key in a table row (``| H | `command-room/shared/scripts/cockpit_helpers.py` |``) or a line like ``Citation key: **H** = `path```. A key ending in `/` names a folder. An undeclared key is not read at all, so check the count: a map with hundreds of citations and a count of ten has keys it never declared; pass them with `--key H=<path>` (or `--alias S/=<folder>/` for a folder) and run again. A declared path from someone's own checkout (`<your checkout>/command-room/...`) is matched to the repo file it ends with.
4. **Which pin a citation uses:** an "at <sha>" on the citation's own line first, then the file's Base or Build line, then "commit <sha>" anywhere, then the first "at <sha>" in the file. So a ledger whose rows came from reviews at different commits needs each row's evidence to say "at <sha>". Where rows have none, run once per review with `--pin` set to that review's base, and read only that review's rows from each run.

It reports each citation as one of:

- **unchanged:** the cited lines are exactly as they were at the pin;
- **moved:** the cited lines are untouched but sit at other numbers or in a renamed file; it gives the new place;
- **changed:** a commit since the pin touched the cited lines, or put a new line inside the range;
- **missing:** the file is gone at the target and git found no rename;
- **unresolved:** it cannot be checked (no pin found, the file was not in the repo at the pin, several files end with that name, or the line is past the end of the file);
- **outside:** a declared key names a file that is not in the repo (a workroom note, a hand-over, a platform file). It is counted and never checked, and it never makes the exit code 1. Those sources go stale by date, not by commit; read them by hand when a finding leans on one.

### Judge each finding

A finding often cites several lines. Judge the finding, not the line:

- **All unchanged:** it stands as it was. Add "rechecked at <short sha>, <date>: unchanged" to its evidence.
- **Moved, nothing changed:** it stands. Add the new range beside the old one, with the sha: `file.py:120-140 (131-151 at <sha>)`.
- **Any changed:** read the cited lines at the target, then one of: it still holds (add "rechecked at <sha>: holds"); it is fixed (status `fixed in <version> (<sha>)`, with what fixed it); it no longer reads the same and needs a fresh look (status `stale at <sha>`, one line on what changed). Never flip a status on the script's word alone: a changed line is a reason to read, not a verdict.
- **Missing:** find where the code went (`git -C <cr1 clone> log --follow --oneline <pin>..<target> -- <path>`, or `git grep` for the function name at the target). Found: judge it as moved or changed. Not found: `stale at <sha>: file gone`.
- **Unresolved:** never count it as unchanged. Fix the citation so it can be checked (the full path for a file name several files share, or an "at <sha>" for its pin) and run again. If it still cannot be checked, say so in the finding's evidence and read it by hand.

Never rewrite a finding's claim. Change its status and add to its evidence, so the history stays readable. The status words are in `references/release_closeout.md`.

When more than about 20 findings need a re-read, hand them to fresh helpers in batches of about 10, and read usage first if this session has a usage tool.

### What's gone stale

Answer in this order, counts first, at most 8 items in full, the rest counted in one line each:

1. **Findings whose code changed** since their pin, and which decisions and specs rest on them (specs and D entries cite finding IDs; search for each ID).
2. **Rulings in force with open propagation rows,** oldest first, with the row that is open.
3. **Questions answered but still shown as open:** a Q entry, a spec or the state board that still waits on something Matthew has ruled. Worse, and listed first if found: a spec that presents an open question as decided.
4. **Documents behind the last release:** specs and maps whose pin is older than the release now on Internal, with how many releases behind.

Close with one line: the item to fix first and why.

## Mode 3: after the release

Fires on "after the release" and "close findings for vX". Run it after each release reaches Command Room Internal. When the release pull request is still open, run its step 4 (the release notes check) on that pull request's head first, so a line with no way to reach it is fixed before the merge.

The steps and the note's form are in `references/release_closeout.md`. In short:

1. **The range:** the release commit, the release before it, and what merged between them.
2. **Findings this release closes:** rerun the pins from the last release to this one, read every finding whose code changed or whose issue is in the release, and flip its status only where the read shows it fixed. A finding the release claims to fix that still holds is a problem for the release notes, and is listed first.
3. **Maps it touched:** every review map with a changed or missing citation gets a dated banner at its top, so the next review knows to read it again.
4. **The release notes check:** every line under "New" in the release's changelog entry, and every feature its headline names, must point at a control a person presses, a phrase a person says, or a run that calls it, found by `git grep` at the release commit. A feature with no way to reach it was not shipped, whatever the notes say.
5. **What this release sets off:** rulings, decisions and parked items that were waiting for it ("after vX", "once he has tested vX") are now due. List them.
6. **The close-out note** in the workroom, and one line for the state board through cr1-board.

## Never

- Record a ruling without Matthew's own words, or write a time that was not read from the clock.
- Present an owner question as decided, or decide a clash between two rulings yourself.
- Delete a ruling, a decision, a finding or replaced wording. Banner it; it stays for history.
- Copy a number into a second place. Cite the one table that owns it.
- Flip a finding's status without reading the code it cites.
- Call a feature shipped until the control or caller that reaches it has been found.
- Put client, personal or money information on GitHub, or any private workroom content into this repo. Scrub every comment with cr1-scrub.
- Open a pull request, merge, cut a release, or change a version. Rules that live in a repo change by pull request, filed as an item.
- Pull, check out or reset a clone a builder may be using. Fetch only.

## Glossary (use these words when you must)

- **Ruling:** Matthew's decision, in his own words, numbered in the rulings file.
- **Decision:** a reversible call by the architect or the coordinator; never a ruling.
- **In force now:** the front page of the rulings file: every ruling that still binds, one line each.
- **Propagation:** carrying a ruling into every spec, issue and rule it changes, the same day.
- **Banner:** one dated line above replaced wording that says what replaced it. The old wording stays.
- **Finding:** one claim from a review, with its evidence and a status.
- **Pin:** the commit a document read, named on its Base line.
- **Map:** a review's written picture of one part of the code, at a pin.
- **Release notes:** what changed in a version; "New" lines name features a person can now use.

Uses: the rulings file, decision sheet, specs, ledger and maps in the workroom; `scripts/recheck_pins.py`; `git` read-only on the cr1 clone; GitHub issues on chaletteholdings/cr1; cr1-scrub before any post; hands off to cr1-board (the board, the hand-over), cr1-report (filing an item), cr1-spec (a ruling that needs a new spec) and cr1-review (a stale map before a review).
