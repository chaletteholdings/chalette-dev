# Session hand-off when the context window fills

The standard way a build chat passes its work to a fresh chat before its context window runs out. Written 2026-11-27, the day a coordinator neared a full context and handed over to the next one by hand. The coordinator side is the full flow; builders follow a lighter form. The skill that runs it is `cr1-handoff`; the hand-over note it keeps is `cr1-board`'s form (`chalette-dev/skills/cr1-board/references/handover_form.md`). This file changes by pull request, and Matthew merges.

## Two gauges, never mixed

- **The context window** is how full this one chat's memory is. When it fills, the app compacts it and the chat loses detail. This file is about that gauge. Read it with the `get_usage` tool's `context.percentUsed` where the app has it; otherwise use the client's own indicator (the composer's context meter), or ask Matthew to read it.
- **Usage limits** are the account's five-hour window and weekly allowance. They are a separate gauge with their own table in `docs/BUILD_METHOD.md` section 8. A successor may be started on another account that has headroom; the hand-over then says which account each chat is on.

Every time in every note is read from the clock (`date`, plain) at the moment it is written. Never estimated, never from memory.

## The coordinator

### 1. Measure

At every milestone (a merge, a release cut or promote, a gate result) read the context gauge and note it in one line in the chat: "Context 64 percent at 15:53 PT."

### 2. At about 70 percent: keep the hand-over current

From the first reading at or above 70 percent, the coordinator keeps one hand-over file, in `cr1-board`'s form, in the workroom. Write it once in full ("hand over", cr1-board), then at each later milestone append a dated **Update** section to the same file (the template is below). Never start a second hand-over file.

What the file must hold, as a checklist. Every item is filled or says "None.":

- [ ] **State:** main (version and sha, read now) and what is released (Internal, and the client repos by count and version only).
- [ ] **In flight:** a table of every piece: branch, head sha, builder, next step.
- [ ] **Open pull requests,** and which gates each still needs. A review line is in a body only when every gate has passed.
- [ ] **Roster:** each builder's name, computer, account, and how to reach it. A chat that can be reached only through another chat says so, and names the chat that relays.
- [ ] **Decisions** recorded since the last hand-over, each with where it is written (the rulings file, an issue).
- [ ] **Owed to the owner:** his tests, his rulings, his word on a fan-out.
- [ ] **Lessons learned,** each also added to the standing checklist (the release recipe's lessons, or cr1-start's coordinator notes section 13 by pull request), and the note says where.
- [ ] **Where the recipes live:** the release recipe, the gate scripts, any script this chat wrote.

No secrets and no client data: no token, key or password, and no client, personal or money information. Session ids and computer names may go in, because the file stays in the workroom.

### 3. At about 85 percent: start the successor

1. **Bring the hand-over current** with an Update, read the clock, and read every sha from git output in this chat.
2. **Write the successor's starting prompt** from the template below, and save it in the workroom beside the hand-over as `next_coordinator_prompt_<YYYY-MM-DD>.md`.
3. **Start a fresh session in the same folder,** named "Coordinator N+1": the `start_session` tool with `initiation: "user_asked"`, `context: "fresh"`, the prompt as its `prompt`, a short `background` (the role and the hand-over file's name), and no worktree for a plain folder (`use_worktree: false`).
   - `user_asked` is right only when Matthew has set this flow as standing. **This rule, once merged, is that standing authorisation:** Matthew merging the pull request that adds it is his word that a coordinator may start its own successor at 85 percent. If a later ruling withdraws it, use `initiation: "offer"` and let him start it.
   - If the account's usage is near its limit, say so to Matthew and name an account with headroom; the successor may run there, and the hand-over records which account each chat is on.
4. **If the tool refuses** (for example, Remote Control refuses a session in another folder, or the app offers no `start_session`), ask Matthew to open it, and give him one paste: the folder to open, the session name, and the prompt file's contents, ready to paste. Nothing else for him to write.

### 4. The switch

1. **The successor reads in,** in the prompt's order, and confirms each in-flight head with `git ls-remote` before acting on it.
2. **It tells every active builder,** in one line each: "Coordinator switch: from now on Coordinator N+1 is the coordinator. Report to it. Nothing in your task changes." A builder reachable only through another chat gets it through that chat, word for word.
3. **It tells the predecessor** it has taken over, takes the coordinator lease (cr1-start's coordinator notes, section 2), and **logs the switch**: an Update in the hand-over file, and a coordinator note in the rulings file, with the time from the clock.
4. **The predecessor then sends nothing more to builders.** One coordinator at a time. It may answer the successor's questions, and it releases the lease if the successor has not already taken it over.
5. **If the predecessor auto-compacts first,** the hand-over file is still the source of truth. The successor works from the file, not from anything the compacted chat says afterwards.

### 5. Never mid-gate

Never hand over between adding a pull request's merge-trigger line (the review line the auto-merge gate merges on) and that pull request's gate result. Finish the step, or hold it: leave the review line out, and put "review line not yet added; waits on gate N" in the in-flight table. The lesson of 2026-11-27: a review line written into a body before its gate passed triggered an early merge.

## Builders (the lighter form)

1. **Measure** the context gauge at each step boundary (a suite finished, a commit, a push, a reply to the coordinator).
2. **At about 80 percent:**
   - commit work in progress locally. Never push half-work unless the coordinator calls for it;
   - write a short builder note next to the brief, in the workroom, from the template below;
   - message the coordinator: `HANDOFF <name>: context <percent> at <HH:MM> PT; note <file name>`.
3. **The coordinator chooses the successor,** a spare session, and hands it the note plus the original brief. Builders never start sessions themselves, so the roster stays in one place.
4. **The successor confirms the branch head** with `git ls-remote origin <branch>` (pushed work) or `git log -1` in the worktree (local work) before touching anything, and says so to the coordinator.

## Templates

### The Update section (coordinator)

Append to the hand-over file, above its last section (the start line stays last).

```
## Update, <YYYY-MM-DD HH:MM> PT (context <percent>, read from get_usage)

- Main: <version> `<short sha>`, read now. Released: Internal <version>; clients <count> on <version>.
- Merged since the last update: <PR, sha>, or None.
- In flight (changed rows only):
  | Piece | Branch | Head | Builder | Next step |
  |---|---|---|---|---|
- Open pull requests: <PR #n: gates passed / gates still needed; review line in only after every gate>, or None.
- Roster changes: <who joined, dropped off, or is now reached through another chat>, or None.
- Decisions since: <number, one line, where written>, or None.
- Owed to the owner: <changes only>, or None.
- Lessons: <one line, and where else it was written>, or None.
```

### The successor's starting prompt (coordinator)

```
start coordinator

You are Coordinator <N+1> for Command Room 1 (chaletteholdings/cr1). You take over from
Coordinator <N>, which is handing over because its context window is full. You coordinate;
you never build.

Read first, in this order:
1. The hand-over: <file name in the workroom>. All of it, the Update sections last and
   newest last. It holds the state, the roster, what is in flight, the open pull requests
   and their gates, and what is owed to Matthew.
2. The rulings file <file name>, from ruling <n> to the end.
3. The plan or spec the work is built from: <file name>, and the order its index gives.
4. The release recipe: <file name>, including its lessons.

Binding rules (all in the files above; these are the ones most easily broken):
- No client, personal or money information on GitHub, ever. Scrub with cr1-scrub before
  every post. Builders use synthetic files only.
- Never add the review line to a pull request body until every gate it needs has passed.
- Internal releases on a green Mac full battery, without asking; a client fan-out only on
  Matthew's word, every time.
- One coordinator at a time: take the lease.
- Read the clock (`date`) before writing any time. Read push output, and confirm every sha
  with `git ls-remote` before you act on it.

Live items: <the two to five things in flight that must not drop, each one line>.

Then, first:
1. List the sessions and confirm the roster against the hand-over.
2. Send each active builder: "Coordinator switch: from now on Coordinator <N+1> is the
   coordinator. Report to it. Nothing in your task changes." <Name any builder reached only
   through another chat, and which chat relays.>
3. Tell Coordinator <N> you have taken over, so it goes quiet.
4. Log the switch: an Update in the hand-over, and a coordinator note in the rulings file.
5. Tell Matthew in a few lines what you pick up first.

No client, personal or money information.
```

The first line, `start coordinator`, loads cr1-start and the coordinator's standing instructions; the rest says what only this hand-over knows. If cr1-start is not installed on the successor's account, the prompt still stands on its own.

### The builder note

Save next to the brief as `builder_note_<name>_<YYYY-MM-DD>_<HHMM>.md`.

```
# Builder note: <name>, <computer>, <account>

Written <YYYY-MM-DD HH:MM> PT, read from the clock. Context <percent>.
Brief: <brief file name>. Coordinator: <name>.

- Piece: <issue or piece id>
- Branch: <branch>; head `<sha>`, local or pushed (read from git in this chat)
- Done: <one line each>
- Left: <one line each, specific enough to act on without asking>
- Open questions: <each, and who it waits on>, or None.
- Suites run: <suite: result, time>, or None.

No client, personal or money information.
```

## Why

On 2026-11-27 a coordinator neared a full context in the middle of a build with more than a dozen builders on two computers. The hand-over worked because a file already held the state, written and then updated at each milestone, and because the successor's prompt said what to read and in what order. Both were done by hand. This file makes them routine: the file is kept current from 70 percent, so a sudden compaction loses nothing, and the successor is started at 85 percent, while there is room to write the prompt well.
