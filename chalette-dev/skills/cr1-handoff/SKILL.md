---
name: cr1-handoff
description: "Use when a Claude Code chat building Command Room 1 (chaletteholdings/cr1) must pass its work to a fresh chat before its context window fills. Use on 'check my context', 'how full is my context', 'context is filling up', 'start the next coordinator', 'start Coordinator N+1', 'hand off to a fresh session', 'builder handoff', 'my context is at 80 percent', and in a coordinator at every milestone (a merge, a release, a gate result). A coordinator keeps its hand-over current from about 70 percent and starts its successor at about 85; a builder writes a short note at about 80 and the coordinator picks its successor. Does NOT fire on 'hand over', 'write the handover' or 'I'm near my limit' (cr1-board, which writes the note this skill keeps current), 'start coordinator' in a fresh chat (cr1-start), or 'where are we' (cr1-board)."
---

# cr1-handoff: pass the work on before the context fills

Matthew is not technical. He builds Command Room 1 with a coordinator and many builders, in separate Claude Code chats, on more than one computer and account. A chat's context window fills over a long day; when it does, the app compacts it and the chat loses detail. On 2026-11-27 a coordinator neared a full context and handed over to the next one by hand. This skill makes that routine: measure at each milestone, keep the hand-over file current from about 70 percent, and start the successor at about 85 percent, while there is still room to write its prompt well.

The rule, its reasons and its three templates (the Update section, the successor's starting prompt, the builder note) live in one place: `docs/SESSION_HANDOFF.md` in the chalette-dev clone (`chalette_dev_clone` in this computer's `config/machine.local.json`, by default `~/repos/chalette-dev`). Read it before the first hand-off step in a chat. If it cannot be read, say so in one line and work from the steps below. The hand-over note itself is cr1-board's form (`cr1-board/references/handover_form.md`); this skill keeps it current and starts the next chat, and never invents a second form.

## Who is running this

These skills are shared by the team (the chalette-dev plugin). Work out who is running them in this order and stop at the first answer:

1. **The local profile.** `config/operator.local.json` in this plugin, when present: its `operator` wins (`"m"` is Matthew). Only Matthew keeps one, on his own computer.
2. **The GitHub account.** Run `gh api user --jq .login`. `chaletteholdings` is Matthew; `erick559` is Erick; any other account is another team member, who gets Erick's steps under their own name. Web and phone chats load a fresh copy of the plugin with no local profile, so this is how they know who is there.
3. **The shared default.** `operator` in `config/operator.json` (Erick).

Say who in one line in the first reply ("Running as Matthew, from the GitHub account."), so a wrong guess shows at once. If the person says otherwise, their word stands for the rest of the chat. If none of the three can be read, never assume: say `FATAL: operator profile unreadable` in one line, then ask once, "Matthew, Erick, or someone else on the team?", and go on with the answer.

- **Matthew (`m`):** everything below as written.
- **Erick, or any other team member:** the same steps, with Matthew's decisions turned into proposals tagged "Proposed by <their name>, Matthew to confirm." A team member never starts a coordinator.

## Which chat this is

- **The role** comes from cr1-start, which named this chat (coordinator, builder, reviewer, architect). If it was not started that way, ask once: "Which role is this chat: coordinator, builder, or none?" A reviewer or architect follows the builder side.
- **The name** is the chat's own ("Coordinator 13", "home-2"). A coordinator's successor is the next number ("Coordinator 14").
- **The computer and account** come from `config/machine.local.json`. If it is missing, say "This computer is not set up yet: say *set up this computer* (cr1-start)", and go on: the gauge and the note still work.

## Two gauges, never mixed

- **Context:** this chat's window. Read it with `get_usage` (`context.percentUsed`, session `self`) where the app has the tool; otherwise the client's own context meter, or ask Matthew to read it. This skill acts on this gauge.
- **Usage:** the account's five-hour window and week, in the same `get_usage` result under `plan`. Its own table is `docs/BUILD_METHOD.md` section 8. Report both figures, and never act on one as if it were the other. A successor may go on another account with headroom; the hand-over says which account each chat is on.

**Every time comes from the clock** (`date`, plain), read when it is written. Never estimated.

## The coordinator

1. **Measure at every milestone:** a merge, a release cut or promote, a gate result. One line in the chat: "Context <percent>, usage <five-hour> / <week>, at <HH:MM> PT."
2. **At about 70 percent, keep the hand-over current.** The first time, say "hand over" (cr1-board) to write the file in full, but keep this chat running: its status is "running and updated in place". At every later milestone, append a dated Update section to the same file, from the template in `docs/SESSION_HANDOFF.md`. Every item on its checklist is filled or says "None.": main and what is released; every piece in flight (branch, head sha, builder, next step); open pull requests and the gates each still needs; the roster (name, computer, account, how to reach it, and any chat reachable only through another); decisions since the last hand-over and where they are written; what is owed to Matthew; lessons, each also added to the standing checklist; where the recipes live. No secrets and no client data.
3. **At about 85 percent, start the successor.**
   - Write a last Update. Read every sha from git output in this chat, never in the same step as a push.
   - Write the successor's prompt from the template in `docs/SESSION_HANDOFF.md` (what to read and in what order, the binding rules, the live items, what to do first) and save it in the workroom beside the hand-over.
   - Start a fresh session in the same folder, named "Coordinator <N+1>": `start_session` with `initiation: "user_asked"`, `context: "fresh"`, the prompt, a short `background`, and `use_worktree: false` for a plain folder. Matthew merging the pull request that added this rule is his standing authorisation for `user_asked`; if a later ruling withdraws it, use `initiation: "offer"` instead.
   - If the tool refuses (Remote Control refuses another folder, or there is no `start_session`), ask Matthew to open it, and give him one paste: the folder, the session name, and the prompt, ready to paste.
4. **The switch.** When the successor says it has taken over, send nothing more to builders. One coordinator at a time. Answer only the successor's questions. If this chat compacts first, the hand-over file is the source of truth, not what this chat says afterwards.
5. **Never mid-gate.** Never start a successor, or stop, between adding a pull request's review line (the line the auto-merge gate merges on) and that pull request's gate result. Finish the step, or hold it: leave the line out and write "review line not yet added; waits on gate <n>" in the in-flight table. A review line written before its gate passed once triggered an early merge.

## The successor coordinator

Started from the prompt, its first line `start coordinator` loads cr1-start. Then, in order:

1. Read in, in the prompt's order, and confirm each in-flight head with `git ls-remote` before acting on it.
2. Tell every active builder, one line each: "Coordinator switch: from now on Coordinator <N+1> is the coordinator. Report to it. Nothing in your task changes." A builder reachable only through another chat gets it through that chat, word for word.
3. Tell the predecessor it has taken over, and take the lease (cr1-start's coordinator notes, section 2).
4. Log the switch: an Update in the hand-over file and a coordinator note in the rulings file, with the time from the clock.
5. Tell Matthew in a few lines what it picks up first.

## A builder

1. **Measure** the context gauge at each step boundary: a suite finished, a commit, a push, a reply to the coordinator.
2. **At about 80 percent:**
   - commit work in progress locally; never push half-work unless the coordinator calls for it;
   - write the builder note from the template in `docs/SESSION_HANDOFF.md`, next to the brief in the workroom: piece, branch, head sha, what is done, what is left, open questions, the suites run and their results;
   - message the coordinator: `HANDOFF <name>: context <percent> at <HH:MM> PT; note <file name>`.
3. **Wait.** The coordinator chooses the successor, a spare session, and hands it the note and the original brief. A builder never starts a session itself, so the roster stays in one place.
4. **A builder taking over** confirms the branch head with `git ls-remote origin <branch>` (pushed) or `git log -1` in the worktree (local) before touching anything, and tells the coordinator the sha it found.

## Never

- Start a successor from a builder, a reviewer or a team member's chat. Only the coordinator starts sessions, and only Matthew's merged rule lets it do so without asking.
- Run two coordinators at once, or let the predecessor message builders after the switch.
- Hand over between a review line and its gate result.
- Write a time or a sha that was not read in this chat.
- Put a secret, a client name, personal information or a money figure in a hand-over, an Update, a prompt or a builder note. Session ids and computer names stay in the workroom and never reach GitHub.
- Write the hand-over into this repo or into cr1. It lives in the workroom.

Uses: `get_usage` (context and plan), the clock, git, `start_session` and session messages, `config/machine.local.json`, the workroom, cr1-board (the hand-over form), cr1-start (the successor's start and the lease), cr1-current (decisions and lessons), cr1-scrub before anything reaches GitHub.
