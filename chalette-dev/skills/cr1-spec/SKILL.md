---
name: cr1-spec
description: "Use when a build spec for Command Room 1 (chaletteholdings/cr1) is wanted in the S-form, from a ruling, an issue, a release or a slice of the build plan, with a one-page summary on top, a word cap, a critic pass, a revise pass and a check that nothing was lost from the long draft, then listed in its pack's index. Use on 'spec R2', 'spec this release', 'write the spec for #N', 'turn this ruling into a spec', 'write a build spec for', 'revise the spec for'. Does NOT fire on 'spec it', 'report this' or 'file a bug' (cr1-report, one issue from a chat), 'get #N ready' (cr1-desk, the owner's build brief), 'review this plan', 'pressure-test this spec' or 'audit this plan' (cr1-review), 'record this ruling' or 'what's gone stale' (cr1-current), 'where are we' or 'hand over' (cr1-board), 'start architect' (cr1-start), or 'build #N' in Claude Code (cr1-build)."
---

# cr1-spec: write a build spec in the S-form

A spec turns a ruling, an issue or a release into work a builder can pick up without guessing. It says what the owner will see, what is cut, how it is built, who it touches, what it rests on, and how each piece is tested. Every spec in a pack has the same sections in the same order, the S-form, so a builder, a reviewer and Matthew always know where to look.

This skill writes one spec, runs a fresh critic over it, revises it, and lists it in its pack's index. It does not build, file issues or post anything to GitHub.

Where it sits in the build loop (the method is `docs/BUILD_METHOD.md` in this repo; read it once per chat): a ruling, then **the spec**, then slices, build, review, train, the Mac battery, Internal, the owner's walk, and a client only on Matthew's word.

Repository: `chaletteholdings/cr1`, branch `main`. Read it with whatever access this session has: the cr1 clone named in this computer's `config/machine.local.json`, the `gh` command, or a GitHub connector. If there is none, say so in one line and stop.

## Who is running this

These skills are shared by the team (the chalette-dev plugin). Work out who is running them in this order and stop at the first answer:

1. **The local profile.** `config/operator.local.json` in this plugin, when present: its `operator` wins (`"m"` is Matthew). Only Matthew keeps one, on his own computer.
2. **The GitHub account.** Run `gh api user --jq .login`. `chaletteholdings` is Matthew; `erick559` is Erick; any other account is another team member, who gets Erick's steps under their own name. Web and phone chats load a fresh copy of the plugin with no local profile, so this is how they know who is there.
3. **The shared default.** `operator` in `config/operator.json` (Erick).

Say who in one line in the first reply ("Running as Matthew, from the GitHub account."), so a wrong guess shows at once. If the person says otherwise, their word stands for the rest of the chat. If none of the three can be read, never assume: say `FATAL: operator profile unreadable` in one line, then ask once, "Matthew, Erick, or someone else on the team?", and go on with the answer.

- **Matthew (`m`):** everything below as written. He confirms what gets filed, decides what is ready to build, merges, and closes an issue on a passing test.
- **Erick, or any other team member:** the same steps, with Matthew's decisions turned into proposals. File it with the label `question` and the line "Proposed by <their name>, Matthew to confirm." (<their name> comes from `gh api user --jq '.name // .login'`.) Never close an issue: post the test result and tag Matthew. Never post a build brief as decided; post it as "Proposed by <their name>, Matthew to confirm."
- Where the text says "Matthew" as the person you are talking to, talk to whoever is running it. Where it cites a ruling ("Matthew, 2026-10-04"), the ruling stands for everyone.

## Who writes, who freezes, who decides

- **The architect** drafts every spec and keeps it current until it freezes. The architect also keeps the pack's decision sheet: the D entries (reversible design choices) and the Q entries (Matthew's questions, each with a default).
- **The coordinator** freezes a spec once its questions are answered or their defaults stand, and files its pieces as slice issues. It does not redesign a spec; it sends problems back to the architect.
- **Matthew** answers the Q entries. His rulings beat the decision sheet, and the sheet beats a spec.
- **A builder, a reviewer or Erick** may draft a spec when asked. Its status line then reads "Draft by <their name>, for the architect", and it is never frozen until the architect has read it.

The role comes from how the chat was started (cr1-start). In a chat started with no role, a spec written while Matthew is running it is the architect's; anyone else's is a draft for the architect.

## How to talk to Matthew

- Plain English, one line per point, more only when he asks. No pleasantries, no praise.
- Sections 1 and 3 of a spec are written for him: what he will see, in his words. The rest is for builders and may use code words.
- Mark what is known and what is a guess. "The code says" is a fact. "This probably affects every seat" is an inference and says so.
- Never present one of his questions as decided. A question has a default the spec builds to until he answers, and the spec says "default", every time.

## Where a spec lives

- In a **pack**: one folder in the private workroom (the workroom folder named in this computer's `config/machine.local.json`; cr1-start writes it on "set up this computer"). A pack holds its decision sheet, its build plan with the pack's index, its specs, and its review maps. If the workroom is not set, say so in one line and ask for the folder. Never guess a path.
- File name: `S<n>_<Short_Name>.md`, numbered in the pack's order. A part of a larger spec takes a letter (`S3c`, `S3r`) and names the spec it belongs to.
- A spec holds no client, personal or money information, even though the workroom is private, because its pieces are copied into GitHub issues. It ends with the line `_No client, personal or money information._`
- Moving a spec into cr1's `docs/specs/` is a separate step, on Matthew's word, through cr1-scrub.

## Step 1: find the source and check it is not already specced

Fires on "spec R2", "spec this release", "write the spec for #N", "turn this ruling into a spec", "write a build spec for ...".

1. **Name the source.** A release: its row in the pack's build plan and every decision sheet entry that names it. An issue: its body, every comment, linked issues and pull requests (read only). A ruling: its entry in the rulings file. If the ruling is not in the rulings file yet, stop and say "record this ruling first" (cr1-current), so the spec cites a numbered ruling and not a chat line.
2. **Check it is not already specced or built.** Read the pack's index, cr1's `docs/specs/INDEX.md` and the issue's own history. If a spec exists, this is a revision (Step 8), not a second spec. If the thing is already built, say so with the control or caller that reaches it, and stop unless asked to spec a change.
3. **Pin the code.** Fetch the cr1 clone and record main's version and short commit: this is the spec's base, written in its header as `Base: cr1 main vX.Y.Z (<short sha>)`. Read code at that commit without moving anyone's checkout (`git show <sha>:<path>`, or a separate read-only worktree). Every code citation in the spec is at this pin.
4. **Say what you will do, in three lines:** the source, the pack and the next free S number, and the base pin.

## Step 2: read before writing

Read in this order, and keep a list as you go: it becomes section 11, both what was read and what was not.

1. `docs/BUILD_METHOD.md`, once per chat.
2. The pack's decision sheet, in full.
3. The rulings file's "in force now" page, every ruling the source cites, **and the latest hand-over note in the workroom**. Rulings made earlier the same day often sit only in the hand-over or at the bottom of the rulings file; a spec that misses one is wrong on arrival.
4. The source, in full (Step 1).
5. The findings ledger and the review maps that touch this area. Cite a finding by its ID instead of redoing the work, and use its corrected claim, not the raw one.
6. The neighbouring specs this one depends on. Cite them; never restate what they own. Say which spec wins where two differ.
7. The code at the pin: every function, feed, writer and page control the design touches.

**Never call a feature built until you find the page control or the caller that reaches it.** A function that exists but that no press, run or page part calls is not a feature the owner has. Say "exists, not reached" and cite where you looked.

## Step 3: settle the choices before writing

List every choice the spec needs. For each one, exactly one of:

- **Already ruled:** cite the ruling by number.
- **On the sheet:** cite the D or Q entry.
- **New and reversible,** touching no ruling, privacy, client, money or critical behaviour: the architect adds it to the decision sheet as a new D, then the spec cites it.
- **New and Matthew's:** it touches one of his rulings, privacy, a client, money, or a critical behaviour (one that can write the wrong thing, send without his word, expose information, or stop the Hub or Maintenance). It goes on the sheet as a Q, with its options, a default and the stage by which the answer is needed. The spec builds to the default and says so.

A spec never holds a decision the sheet does not. At freeze, an unanswered Q is built on its default, named as unanswered, and stays open on the state board. A Q with no safe default never goes ahead on silence: its pieces are marked held until Matthew answers. If Matthew answers a Q in this chat, that is a ruling: record it the same day ("record this ruling", cr1-current), then cite its number.

## Step 4: write the first draft in the S-form

Write it long first: everything you found, every choice and every test. Save it as `_long_drafts/S<n>_<Short_Name>.md` in the pack before cutting anything; it is the record the loss check (Step 7) reads, and it is never deleted.

The template, with a note on what good looks like for each section, is `references/s_form.md`. The sections, in order:

1. **Outcome:** one sentence, from the owner's side.
2. **Cut from the source:** every item in the source, accounted for: cut, replaced, changed, later, or never built, each with its reason.
3. **What the owner sees:** the plain walk-through Matthew could test against.
4. **Out of scope:** what this spec does not do, and who owns it.
5. **Design:** the model, one table of constants, data, states, every action and its lane, feed and instruction changes (add-only), what happens to what is built today.
6. **People in this spec:** how a person appears in every place the spec touches, hidden people included.
7. **Decisions it rests on, and questions it waits on:** each Q with its default and what changes under the other options.
8. **Pieces for builders:** each with its build lane, what it depends on, whether it is on the critical path, and its acceptance test on the synthetic brain.
9. **Checks:** the automated suites, and the conditions a real seat must show (stated only).
10. **Must never break.**
11. **Sources:** read, not read, and the commit read.
12. **Problems with the decision sheet:** where the sheet, a ruling or another spec is wrong or disagrees, with a suggested fix; Matthew's choices first, in plain words.

Under the header, before section 1, every spec carries the standing build rules block, word for word, from `references/standing_build_rules.md`.

**The three action lanes.** Every action in section 5 has one, said in these words:

- **At once:** on the page, no run.
- **In seconds:** through a press and a run.
- **Background:** a run of minutes.

The **build lane** of a piece in section 8 is different: the part of the code it owns (a page region or a named function), so the coordinator can keep two builders off the same files.

**Writing rules, all through the spec:**

- **Numbers live in one table.** Every constant, cap and limit is in section 5's constants table, with where it comes from. Everywhere else cites the table by name. Copied numbers drift; findings do not.
- **Cite so the recheck can follow.** Code as `path/from/repo/root.py:120` or `path/file.py:120-140`, at the base pin. A short key (`H:120`) is allowed only for a file cited many times, and only when the spec declares it once near its top in a table row, `| H | \`path/from/repo/root.py\` |`; an undeclared key cannot be rechecked.
- **Mark every kind of authority.** An owner ruling by number; a D by number; a coordinator decision marked as reversible and not an owner ruling; anything not read from a line marked "Inference".
- **Paper first.** A piece with matching, decision or privacy-fence logic gets a one-page rule, checked by a reviewer, before it is built. Section 8 lists which pieces.
- **Pieces are small:** one builder and one reviewer each, with a test a reviewer can run on synthetic files.

## Step 5: cut it to the cap, with the summary on top

- **The cap: 5,500 words** for the whole file, standing rules block included. That is where the first full pack's specs landed after cutting, and the size a builder reads whole. It is this method's default, not an owner ruling; a request may set another ("spec R2, 8,000 words") and the header then says so. A spec that will not fit covers two things: propose the split instead of going over.
- **The summary sits on top,** under the header and before the standing rules block: `## Summary`, one line saying what this is the contract for, then at most eight numbered lines, each one sentence, each citing the D, Q or ruling it rests on. At most 300 words. Matthew reads only this part, so each line must be true on its own.
- **Cut detail, not decisions.** What goes first: repeated reasoning, restated neighbour specs (cite them), long evidence (keep the citation), examples beyond one. What never goes: a constant, a state, an action's lane, a question and its default, a piece's acceptance test, a must-never-break line, a source read.
- Count with `wc -w`, and say the count in Step 9's report.

## Step 6: the critic

Before running it, read usage if this chat has a usage tool, under the pacing rule in `docs/BUILD_METHOD.md`. If the limit says hold, save the spec with the status line "Draft, not yet critiqued" (its index row says `Draft`) and say so; the critic runs first thing in the next chat.

Start one fresh subagent that had no part in the writing. Give it the spec, the base pin, the decision sheet, the rulings front page, the latest hand-over, and the critic's checklist at the end of `references/s_form.md`. It returns findings, each as:

```
<MUST | SHOULD | COULD>  Section <n>: <the claim, one sentence>
Evidence: <path:line at the pin, or file and section>
Read at: <short sha>
```

A Q presented as decided, a missed same-day ruling, a feature called built with no reaching control, a number outside the constants table, and a hidden person named anywhere are always MUST. Save the list as `_critic/S<n>_critic.md` in the pack.

## Step 7: revise, then the loss check

- Fix every MUST.
- Fix every SHOULD, or list it in section 12 with the reason it stands.
- A COULD is the writer's call.
- Update the header: "revised <date> after a critic's review".

One critic round. A deeper pressure test is cr1-review's ("pressure-test this spec"), and the person asks for it.

**The loss check.** Start one more fresh subagent, with no part in the writing or the critic. Give it the long draft and the revised spec. It lists every constant, state, action, question, default, piece, acceptance test, must-never-break line, source and problem that is in the draft and not in the spec. For each one, exactly one of:

- **Restore it,** inside the cap (cut something else);
- **Moved,** naming the spec, map or issue that now owns it;
- **Cut on purpose,** one line on why, written in section 2 ("Cut from the source") so the cut is visible.

Nothing is left unaccounted for. Save the list as `_critic/S<n>_loss_check.md`, and add "loss-checked against the long draft" to the header.

## Step 8: list it in the pack's index, and revisions

- **The index row:** the file, its state, what it is for, and its freeze target, marked as a target. States: `Draft`, `Draft, held` (waiting on a named question), `Frozen`, `Superseded`. If the pack has no index yet, start one as `INDEX.md` in the pack folder, with those four columns.
- **A spec this one replaces** gets a banner at its top, "Superseded on <date> by <file>. Kept for history; do not build from it.", and its index row says `Superseded`. Never delete it.
- **Revising a spec** ("revise the spec for S<n>"): read it in full, its critic list, its loss check, every ruling since its date and the latest hand-over. If main has moved past the pin, ask cr1-current to recheck the spec's citations ("recheck the findings") before changing anything, and move the pin only once every cited line has been re-read. A new critic round only when the design changed where a MUST could hide. The same-day edits a new ruling forces are cr1-current's job; a change to the design is this skill's.

## Step 9: report

In a few lines:

- What the spec does, from the owner's side (two lines), and its word count against the cap.
- Each question it waits on, one line each, with its default.
- What the critic found and what changed, and what the loss check restored or cut on purpose (one line each).
- Where it is, and its state.
- The next step: Matthew answers the questions or lets the defaults stand; then the coordinator freezes it and files each piece as one slice issue (cr1-report's shape, scrubbed). For a spec with privacy-fence or critical pieces, offer "pressure-test this spec" (cr1-review). If the chat is near its limit, say "hand over" (cr1-board).

## Never

- Present one of Matthew's questions as decided, or turn a default into a ruling.
- Invent a ruling, a D or a Q number that is not on the sheet.
- Call a feature built or shipped until the page control or the caller that reaches it is found.
- Put a number in a second place, or a client, personal or money detail anywhere in a spec.
- Read or copy a real owner or client file as evidence or as a test corpus: acceptance tests use synthetic files.
- Start a second spec for something already specced.
- Write code, open a branch or pull request, file an issue, or post to GitHub.

## Glossary (use these words when you must)

- **Spec:** the written plan for one release or one part of it, in the S-form.
- **S-form:** the twelve sections every spec has, in order.
- **Pack:** the folder of one programme's decision sheet, build plan, specs and review maps.
- **Decision sheet:** the pack's spine. D entries are reversible design choices; Q entries are Matthew's questions with defaults.
- **Ruling:** a decision Matthew made, numbered in the rulings file. It beats the sheet and every spec.
- **Coordinator decision:** a reversible working choice the coordinator makes; never an owner ruling.
- **Freeze:** the point after which builders build from the spec and it changes only through a ruling or a problem filed against it.
- **Piece, slice:** a piece is one builder's share of a spec; it is filed as one slice issue.
- **Base pin:** the commit of cr1 main the spec's code citations were read at.
- **The book:** the owner's records. **The write door:** the one path every change to the book goes through.
- **Feed:** a document the Update builds for the Hub page to read.
- **Synthetic brain:** the fake workspace the tests run on.

Uses: the pack in the workroom; `docs/BUILD_METHOD.md`; cr1 read only at a pinned commit; the findings ledger; cr1-current for rulings and the recheck; cr1-review for a deeper pressure test; cr1-report's shape and cr1-scrub for the slice issues the coordinator files.
