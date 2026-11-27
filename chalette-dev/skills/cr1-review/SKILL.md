---
name: cr1-review
description: "Use when Matthew, the architect or the coordinator wants a Command Room 1 (chaletteholdings/cr1) plan, spec or build document put through an adversarial review before anyone builds from it: maps of what exists, one reviewer per lens, a skeptic on every serious finding, a completeness critic and a scribe, in three sizes (quick, standard, full; full only on Matthew's word after a usage check). Use on 'review this plan', 'pressure-test this spec', 'audit this plan', 'adversarial review of [document]', 'quick review of', 'full review of'. Does NOT fire on 'start reviewer for PR #N' (cr1-start), the fresh reviewer inside 'build #N' (cr1-build), 'spec R2' or 'write the spec for #N' (cr1-spec, which runs its own critic pass), 'recheck the findings' or 'what's gone stale' (cr1-current), 'where are we' (cr1-board), or 'stress test' and 'convene the board' on a business decision (Command Room's own skills)."
---

# cr1-review: the adversarial review

Before builders start from a plan or a spec, a team of agents tries to break it. Readers map what exists. One reviewer per lens looks for what is wrong, missing or risky, each from one angle only. Every serious finding goes to its own skeptic, whose job is to refute it from the sources. A completeness critic asks what the whole team missed. A scribe writes it all down in one file, in the findings ledger's form, naming the commit it read.

Why it works: a plan read by the chat that wrote it agrees with itself. Independent readers who are each told to find fault, and a skeptic who is told to knock the finding down, leave only what the evidence holds, usually narrowed to what is really true. The model for this skill is the review of the Hub plan to version 1 (2026-11-26): seven lenses, a skeptic on every must and should finding, and every finding that survived came out narrower than it went in.

In the build method (`docs/BUILD_METHOD.md` in the chalette-dev clone) this is the check between a written plan or spec and the slices builders take. It is not the per-pull-request review: that is the fresh reviewer inside cr1-build, or a chat started with "start reviewer for PR #N" (cr1-start).

It needs Claude Code with the Workflow tool, the cr1 clone and the workroom on this computer. The paths come from `config/machine.local.json` in this plugin (cr1-start writes it on "set up this computer"). If any of those is missing, say which in one line and stop.

## Who is running this

These skills are shared by the team (the chalette-dev plugin). Work out who is running them in this order and stop at the first answer:

1. **The local profile.** `config/operator.local.json` in this plugin, when present: its `operator` wins (`"m"` is Matthew). Only Matthew keeps one, on his own computer.
2. **The GitHub account.** Run `gh api user --jq .login`. `chaletteholdings` is Matthew; `erick559` is Erick; any other account is another team member, who gets Erick's steps under their own name. Web and phone chats load a fresh copy of the plugin with no local profile, so this is how they know who is there.
3. **The shared default.** `operator` in `config/operator.json` (Erick).

Say who in one line in the first reply ("Running as Matthew, from the GitHub account."), so a wrong guess shows at once. If the person says otherwise, their word stands for the rest of the chat. If none of the three can be read, never assume: say `FATAL: operator profile unreadable` in one line, then ask once, "Matthew, Erick, or someone else on the team?", and go on with the answer.

- **Matthew (`m`):** everything below as written. He confirms what gets filed, decides what is ready to build, merges, and closes an issue on a passing test.
- **Erick, or any other team member:** the same steps, with Matthew's decisions turned into proposals. File it with the label `question` and the line "Proposed by <their name>, Matthew to confirm." (<their name> comes from `gh api user --jq '.name // .login'`.) Never close an issue: post the test result and tag Matthew. Never post a build brief as decided; post it as "Proposed by <their name>, Matthew to confirm."
- Where the text says "Matthew" as the person you are talking to, talk to whoever is running it. Where it cites a ruling ("Matthew, 2026-10-04"), the ruling stands for everyone.

## Who may start which size

| Size | About | Use it for | Who may start it |
|---|---|---|---|
| quick | 8 agents | One spec, one plan section, a fix check, or a paper rule (any part with matching, decision or privacy-fence logic gets a one-page rule checked before it is built) | Anyone running the build: the architect, the coordinator, a builder on its own paper rule |
| standard | 25 agents | A release plan, or a spec with several pieces | The architect or the coordinator, after the usage check |
| full | 120 agents | A whole-product plan, or anything that sets the next weeks of work | Only on Matthew's explicit word in this chat, given after he has seen the usage reading. His yes covers that one run. |

These are the review sizes of `docs/BUILD_METHOD.md` section 8. The exact caps (maps, lenses, skeptics per size) live in one table, `SIZES`, in [references/review_workflow.md](references/review_workflow.md). Cite that table; never copy its numbers.

A team member gets the same steps under their own name. What the review finds is a proposal either way: the architect or Matthew acts on it.

## How to talk to Matthew

- Plain English. No file names, branch names or code unless he asks. If a technical word is unavoidable, explain it in the same sentence.
- Short. Lead with what changes, then how sure the team is.
- Mark what is known and what is a guess. "The skeptic confirmed it at the code" is a fact; "this probably affects every seat" is a guess and says so.
- Never open with pleasantries. No praise.
- A question that is his stays his. Put it to him with a suggested default, and never write it up as decided.

## Step 1: say what is under review, and why

Name the documents (full paths) and the one decision the review informs ("Is spec S1 ready for builders?"). If the person said only "review this plan", ask once which document and what rests on it.

## Step 2: read what was decided today

Before anything else, read the rulings file in the workroom (its "in force now" front page, then everything dated today) and the newest hand-over note in full. Note every ruling or decision made after the documents were written. This is the first of the two lessons built into this skill (below). The run's first stage reads them again, so every reviewer and skeptic works from the same list; you read them first so the question and the lenses are the right ones.

If the review builds on earlier work (an earlier review's maps or findings), recheck that work first: say "recheck the findings" (cr1-current) on it, and read the newest release close-out note. A map the close-out lists as touched by a release is mapped again, not reused. Pass the rest to the run as `prior`, each with what its recheck said.

## Step 3: pin the commit

Every output names the commit it read. Pick a cr1 clone that nothing will pull while the run is going (a read-only clone, or a worktree at the commit), then note `git -C <clone> rev-parse --short HEAD` and the version it carries ("cr1 main v6.12.5"). If the clone moves during the run, the agents read through `git show <commit>:<path>`, so their line numbers still hold.

## Step 4: choose the size, then check usage

1. Choose the size from the table above. When unsure, quick for one document, standard for a spec pack.
2. Read usage with the usage tool (`get_usage`) if this session has one, before every review of any size. The usage bands and Matthew's ceiling are in `docs/BUILD_METHOD.md` section 8, whose home is the rulings file's "in force now" page; read them there, not from memory.
   - At the band where nothing new starts (80 percent of the five-hour window, as ruled on 2026-11-26), no review starts. Say when the window resets and stop.
   - The ceiling allows two reviewers at once. Count a review run as one of them.
   - With no usage tool, ask Matthew for a reading before a standard or full review. A quick one goes ahead, with "no usage tool in this session" as its reading.
3. For a full review, tell Matthew in two lines: the reading, and that a full review is the costliest run the team makes (about 120 agents; one of about 129 once hit the limit twice and had to be resumed). Best started just after a reset. Wait for his word in this chat. Do not start one on a computer about to run gate 9 or a release battery's heavy checks: the team's own load once made a heavy suite time out there.

## Step 5: choose the lenses and the maps

- **Lenses:** take the default set for the size from [references/lenses.md](references/lenses.md), with the swaps it lists for a spec, a release plan or anything about people. Copy each lens's key and question into the run's args word for word. The lens questions live in that file and nowhere else.
- **Maps** (standard and full): one area each that reviewers must be exact about, with what to read and what to write down. Leave them out and the run's scoper proposes them. Guidance is in the workflow file under "Good map areas".
- **Output folder:** `<workroom>/reviews/<date>_<tag>/`, created before launch. Never a folder inside a repo: this toolkit is public, and the findings cite private plans.
- **Tag:** short, date first, not used before in the ledger (`1126-s1`). It prefixes every finding id.

## Step 6: launch

Run the Workflow tool with the script in [references/review_workflow.md](references/review_workflow.md), copied unchanged, and the args that file describes. Read the date from the clock first; the script cannot.

Keep the run id and the saved script path from the result. Do not end your turn while the run is going unless you say what you are waiting on and give the run id, so the next chat can pick it up.

## Step 7: if a limit stops the run

The run stops itself, and returns `stopped` with the stage it reached, when most of a stage's agents come back empty (which is what a usage limit looks like). It never writes a half-finished findings file.

1. Do not start a new run.
2. Tell Matthew in one line what finished, what waits, and when the window resets.
3. After the reset, read usage again, then resume from the run id: the Workflow tool with the saved script path and `resumeFromRunId`, same args. Finished work comes back from the cache; only the rest runs.

## Step 8: read the result, then tell Matthew

1. Read the findings file (`90_findings.md`) in full before saying anything. Check that its third line is `Base: <version> (<commit>)` and that the commit is the one you pinned.
2. Tell Matthew in a few lines: how many must and should changes, the "Read this first" lines in plain words, the questions only he can answer, and how sure the team is. Then where the file is.
3. If the clone was not at the commit, or a document was written against an older commit, say that its line numbers need re-checking before they go into a spec.

## Step 9: file what it found

1. **The ledger.** Add the scribe's "Ledger rows" table to the findings ledger (`docs/BUILD_METHOD.md` names it; it is private, in the workroom), and one row for this review in the ledger's index: the date, what was reviewed, the commit, the size, the counts, the folder.
2. **Questions for Matthew** become Q entries on the decision sheet: the question, why it is his, a default the specs assume until he answers, and the stage by which the answer is needed. Never as decided.
3. **Decisions the architect can take** (reversible design choices) become D entries, written by the architect, not by this skill.
4. **The documents** are revised by whoever owns them (a spec through cr1-spec). This skill never edits them.
5. **Rulings** a finding changes are recorded through cr1-current, the same day, with every spec and issue they touch.
6. **Anything bound for GitHub** (an issue, a comment) goes through cr1-scrub first, and through cr1-report's shape for an issue: shapes, never names.

## The ledger form

| Column | What goes in it |
|---|---|
| ID | `<tag>.<lens>-<n>`, or `<tag>.critic-<n>` for the critic's own findings |
| Finding | The claim in one sentence: the skeptic's corrected claim where there is one |
| Tags | From the tag list in the script (`TAGS`), nothing else |
| Conf. | The skeptic's high, medium or low; "not verified" where no skeptic checked it |
| Evidence | Repo `path:line` or `path:start-end`, a workroom file and section, issue or PR numbers, ending with `at <commit>` so the row names its own commit inside a ledger that holds rows from many reviews |
| Status | `open` when filed, or `refuted (<date>)` for a finding its skeptic knocked down (kept so nobody raises it again). Later, only through cr1-current and only after a read: `fixed in vX.Y.Z (<sha>)`, `stale at <sha>`, `superseded by <ID>`, `refuted (<date>)` |

These are the status words of `docs/BUILD_METHOD.md` section 7; keep to them. A row whose Conf. is "not verified" is open but is never quoted as true until a skeptic or a read at the code has checked it.

Never rewrite a row. Change its status and add to its evidence, or add a new row and mark the old one superseded. After each release, cr1-current rechecks every citation against the new main from its `at <commit>` (or the findings file's `Base:` line) and reports each as unchanged, moved, changed or missing.

## The two lessons built in

1. **Read today's rulings before reviewing.** A plan once missed a stream of work Matthew started that same afternoon, and only the review's last critic caught it. On this build, rulings and decisions land many times a day, in different chats on different computers, and a note written on one computer is not always synced to the other when the next chat reads it. A review run from the documents alone reports settled questions as open and misses the newest constraint. So: you read them first (step 2), the run's first stage is a context reader, every reviewer and skeptic gets its list, and a skeptic names the ruling that settles a finding, which is then refuted or narrowed.
2. **Shipped means reachable.** A review once found a helper that was written, tested and released, and that no control on the page called, so the feature it served did not exist for anyone. So: no agent calls a feature shipped, built or live until it has found the page control, press handler, task step or caller that reaches it at the commit; the reach lens runs in every size; and a release note may name only features a press or a task reaches.

## Never

- Edit the documents under review, the code, or anything on GitHub (read-only `gh` only).
- Start a full review without Matthew's word in this chat, or any review once the five-hour window is at the band where nothing new starts.
- Write a finding, a map or a ledger row with a client, prospect or family name, a money figure, an email address or text copied from real notes. The team roles Matthew, Erick, Ana and Carlos may be named.
- Let any agent open the owner's real record, mail or a client folder, or sample real files for a test.
- Call a finding confirmed without its skeptic, or a "consider" verified.
- Soften, merge or drop findings. Two that overlap are both kept.
- Present a question that is Matthew's as decided.
- Put a review folder inside a repo.

## Glossary (use these words when you must)

- **Lens:** one question one reviewer asks, and only that one.
- **Map:** one area of the code or the plans, written down once with its evidence so reviewers do not each re-read it.
- **Skeptic:** an agent told to refute one finding from the sources. What survives it is the corrected claim.
- **Completeness critic:** the agent that asks what the whole team missed.
- **Scribe:** the agent that writes the findings file.
- **Commit:** the exact version of the code that was read. Line numbers are true only at that commit.
- **Run id:** the Workflow tool's name for one run, used to resume it.
- **The five-hour window:** the usage allowance that resets every five hours; the weekly allowance is separate.

Uses: the Workflow tool; read-only git and `gh` on chaletteholdings/cr1; the rulings file, hand-over notes and findings ledger in the workroom; cr1-scrub before anything reaches GitHub; hands on to cr1-spec, cr1-current and cr1-report.
