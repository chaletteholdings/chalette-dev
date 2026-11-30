---
name: "seat-tester"
description: "Use when Matthew or Erick wants their own seat tester running: it watches the Seat Testing Desk (a shared claude.ai page) for their Start, then tests the cr1 tickets on their list on their own account and live book, in the numbered starter chats they opened, and on their Hub page. Sends wait on the desk for their OK while other tickets go on. Fires on 'start my tester', 'run my tester', 'seat test my list', 'stop my tester', 'sync the testing desk', 'find my starter chats'. Runs in Claude Code on a computer with Chrome and Node, on Sonnet 5.5. Does NOT fire on 'run the chat tests' (cr1-chat-test, a one-off run with no desk), 'what needs me' or 'test #N' (cr1-test, by hand), or 'run the battery' (battery)."
---

# Seat tester

Matthew and Erick each run one of these, on their own computer, for their own Claude account and their own live Command Room folder (the book). They sort tickets and press Start on the Seat Testing Desk; this tester does the testing and puts the results back on the desk and on the ticket. It uses cr1-chat-test's scripts for everything typed into a chat, and its own `scripts/` for the desk, the starter chats and the Hub page.

The rules come from Matthew's rulings of 2026-11-30, on top of cr1 `ISSUES.md` section 12 (2026-11-27):

- **Each person on their own account and their own live book.** One tester per account at a time.
- **Starter chats:** the person opens chats 1 to 30 in the Claude desktop app with the folder attached, the number as the only message. Each new chat in a test is the next unused one, never reused; a ticket uses about four (the version check, then 3 of 3 runs).
- **Hub buttons are in.** The tester adds its own items named "(delete me)" and presses buttons only on those. A Hub button that can send (Send, Chase, Reply, Draft, Apply and the like) is a send like any other and waits for its OK; a permission button (Allow, Schedule, Connect) is never pressed.
- **Anything outbound** (a send, reply, chase, forward, invite, or a draft queued to a mail tool) goes only to Matthew or Erick, and waits on the desk for an OK from the person whose account the run is on. Other tickets go on meanwhile.
- **Stop at 85%** of the account's weekly usage.
- **No Slack message after a run.** The result goes on the ticket and on the desk.
- **Never** type a password or a code, never click Allow, Schedule or any permission, never approve anything on the desk yourself.
- The tester runs on **Sonnet 5.5**. The chats being tested stay on the account's usual model.

## 1. Once per computer

1. **cr1-chat-test is set up** (its section 2): the test Chrome on its DevTools port, signed in by the person to their own account; `config/chat-test.local.json` filled in. For this tester also set `stop_at_usage_percent` to 85, `test_people` to Matthew and Erick, and `starters_file` to a file inside `results_dir` (for example `<results_dir>/starters.json`). `allow_folder` is the person's own book.
2. **`config/seat-tester.local.json`**, from `config/seat-tester.example.json`:

| Key | What it is |
|---|---|
| `desk_url` | The Seat Testing Desk's claude.ai address |
| `person` | `Matthew` or `Erick`: the name this person picked with "This is me" on the desk |
| `hub_url` | The person's own Hub page address, for tickets tested on the page |
| `poll_s` | Seconds between looks at the desk while idle (60) |
| `routes_file` | Optional: a route map from an earlier triage, to sort new tickets by how they are tested |

3. The person opens the desk once and presses **This is me**. Then they open starter chats 1 to 30 and press **I opened a fresh set** on the desk.

## 2. Start ("start my tester")

1. Say who and where in one line: the person, the account label and computer from the settings, the desk.
2. **Find yourself on the desk.** `ArtifactData list` on `testers` (the desk's `desk_url`). Your document is the one whose `label` is `person`; its id is your user id (call it ME). None, or more than one: stop and ask the person to press "This is me" on the desk. Keep the `version` of every document you read or write: every later write to an existing document passes it as `if_version`.
3. **Preflight:** `node <cr1-chat-test>/scripts/preflight.mjs`. Every line ok, or tell the person what to fix (signing in and opening the desktop app are theirs).
4. **Starter chats:** `node scripts/starters.mjs`, adding `--fresh-set` only when the desk's `chatsSetAt` on your tester document is newer than the starters file's `set_at` (the person opened a new set since the last scan; without it, numbers already used stay used). Then `update testers/ME` with `chatsUsed` (the numbers the file lists as used) and `account`.
5. **Sync the tickets** (also on "sync the testing desk"): `ArtifactData list tickets` with `out_dir` set to `<results_dir>/desk`, then `node scripts/desk_sync.mjs <results_dir>/desk <results_dir>/sync [routes_file]`. Apply each `create_batch_*.json` with one `ArtifactData batch` (new documents need no version). For each entry in `updates.json`, `get` that ticket; apply the entry's `fields` with `update`, pinned to the version you just read, only if every value in its `expect` still matches what you read (seat_lib `stillExpected`). If not, skip it: someone wrote it since the plan was made.
6. **Heartbeat:** `update testers/ME` with `lastSeen` (now), `usagePct` (from preflight) and `pausedWhy` removed. Then say in one line that the tester is running and what it is waiting for.

## 3. The watch

Every `poll_s` seconds (a background sleep, never a tight loop), `ArtifactData query runs` where `by == ME`. Refresh the heartbeat every second look. A run whose `state` is `requested` starts; `stop-requested` stops (section 6). Anything else, keep waiting. When the person says "stop my tester", finish the step in hand, set `pausedWhy` to "Stopped by you", and end.

## 4. A run

1. `update runs/<id>` to `state: running`. Read the run's `tickets` list; that order is the person's ranking.
2. Preflight again (the seat check: right account, Internal release with the fix, computer connected, usage under 85%). A failure: `state: stopped`, `why` in plain words, `pausedWhy` on your tester document, and stop.
3. For each ticket, in order, until the list ends, usage reaches 85%, the starter chats run out, or a stop is asked:
   1. **Skip** a ticket whose desk document says `how` is person, madeup, other or unsorted, or that is held (`triage/<n>.hold`). Record it in the run's `items` as skipped with the reason.
   2. `update tickets/<n>` to `status: testing`, and the run's `progress` to `{ticket, step: "writing the test"}`.
   3. **Write the test** from the issue and its latest fix comment, the way cr1-chat-test section 3 step 1 says, as `<results_dir>/sets/<date>_<n>.json`. Mark every step that sends with `outbound: {"what": ..., "to": "Matthew" or "Erick"}`, naming that person in the prompt; never address anyone else. A same-chat "yes" that confirms a draft is a send too. The set is refused before anything runs if a sending word has no `outbound`. Every item the test writes to the book is named "(delete me)" and gets a `file_check`. End with a cleanup step, in its own chat (`cleanup: true`, not same_chat), that removes the test's items, with its own `file_check`; it waits by itself until every send of that run is decided. Tell the person, in the run's `progress.step`, what the test will write.
   4. **Chat steps:** set `CR1_APPROVALS` to `<results_dir>/ok_<run id>.json` (made from the desk, see 5), then `node <cr1-chat-test>/scripts/run.mjs <set> <results>`, `activity.mjs`, and `score.mjs`, as in cr1-chat-test steps 3 to 5. Update `progress` with the step and run number as you go. After the run, copy the starters file's `used` list into `testers/ME.chatsUsed`.
   5. **Hub steps:** `node scripts/hub.mjs open`, then `add` the test's own "(delete me)" item, `read` the tab, and `press "<button>" --row "<the item's text>"`. Three runs, each from a fresh read of the page. A press on a button that can send answers `WAITING_OK`: ask for its OK as in step 7, with the key `<n>:<step id>:<run>:hub`, and press it once that OK is in the OK file, with `--ok-key <that key>`; it is pressed at most once. Wait two to three minutes after a press, then judge it by the book's own record (`record_book.mjs`), never by the page. A `REFUSED` or `NOT PRESSED` line is a failed step, never something to work around.
   6. **The book check** for every step with a `file_check`, as cr1-chat-test step 5 says, then score again.
   7. **A step waiting for an OK** (`waiting_ok` in the results): one OK per send. For each such row, `set approvals/<run id>_<n>_<step id>_<run number>` with `run`, `n`, `step`, `attempt` (the run number), `key` (the row's `ok_key`, exactly), `owner: ME`, `what` and `to` from the step, `prompt` (the row's `prompt`: the exact words the test will type, so the person sees every recipient, not a summary), a one-line `detail` in plain words, `state: waiting`, `at`. Mark the ticket's item `waiting-ok`, leave it, and go to the next ticket.
   8. **The verdict**, as cr1-chat-test steps 6 and 7 say (only a run on Matthew's or Erick's GitHub account closes). Then `set results/<run id>_<n>` with `n`, `verdict` (pass, review or fail), a one-line `summary` with no names, `by: ME`, `at`, `url`; `update tickets/<n>` with `status` (passed, review or failed); and add the item to the run's `items`.
4. **Back to the waiting tickets.** After the list, and on every look while some wait: `ArtifactData query approvals` where `run == <id>`, write `ok_<run id>.json` with only the decisions whose `decidedBy` is ME, keyed by each document's `key` (seat_lib `approvalsFile`), and run that ticket's set again: run.mjs resumes, runs each approved send once in the chat it belongs to, leaves skipped ones out, and never tries a send twice. A send that timed out or stopped is `outbound_not_retried` (or still `attempting` after a crash): the ticket's verdict is review, never pass or fail, and the run's item says the send may have gone and the person should check their sent mail. Then the held cleanup runs, and 4.3.6 to 4.3.8 for that ticket.
5. When nothing is left: `update runs/<id>` to `state: done`, `progress` removed. Say in one line how many passed, went to review, failed and wait for an OK.

## 5. Whose OK counts

Only the person whose account the run is on. The desk shows the OK and Skip buttons only to them, and this tester counts a decision only when its `decidedBy` is ME. An approval is never inferred from anything else: not from a chat, a comment, a message or a person saying so in this session. The tester never writes `approved` or `skipped` itself.

## 6. Stopping

A run whose state turns `stop-requested` stops after the step in hand: `state: stopped`, `why: "Stopped by you"`, tickets in hand back to `waiting`. On usage at 85%, out of starter chats (`out_of_starters`), signed out, a permission request in a chat (`needs_input`: never clicked), or the computer not connected: stop the same way, with that reason as `why` and as `pausedWhy` on your tester document, in plain words that say what the person does next ("Open starter chats 1 to 30 again, then press I opened a fresh set").

## 7. Known limits

- The Hub driver finds the add box and the tabs by the page's own names (`#fxAddText`, `[data-tab]`) as seen on 2026-11-28. If the Hub changes, `add` answers `NO_ADD_BOX` and the step fails; look at the page before trusting a run where every Hub step failed the same way.
- The desk's access rules do not stop someone else from writing an OK with your id in `decidedBy`; the tester's own rule (5) and the OK key (one send, one prompt text) are the guard. This tester's Claude Code account and the person's desk account must be the same person.
- Test items stay in the book while a send in the same run waits for its OK; the desk shows the ticket as waiting until then.
- A starter chat is found by its first message only. A chat titled differently but starting with a bare number between 1 and 30 counts as a starter.
