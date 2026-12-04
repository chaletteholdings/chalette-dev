---
name: "cr1-chat-test"
description: "Use when Matthew wants Command Room 1 fixes tested automatically in a real Claude chat in a browser, on the Command Room Internal plugin: 'run the chat tests', 'run the chat UAT', 'test the needs-UAT issues in chat', 'chat-test #N', 'run the browser tests'. Writes a test set from the cr1 issues waiting on a test, drives claude.ai through Chrome, reads which skill and plugin answered, scores every step, closes the cr1 issues that clearly pass, and lists everything else for a person to check. Runs in Claude Code on a computer with Chrome and Node. Does NOT fire on 'what needs me' or 'test #N' (cr1-test, the hand-run test script), 'report this' (cr1-report), or 'run the battery' (battery)."
---

# cr1 chat test

Most cr1 issues wait on a test in the real product, not on a build. This skill runs those tests without a person at the keyboard: it types each test prompt into a real claude.ai chat, waits for the answer, reads which skill and which plugin answered, and scores the answer against the checks in a test set. Issues that clearly pass are closed on cr1 with the evidence. Everything else comes back as one short list for a person to look at.

Where things are (owner ruling, 2026-11-27): the issues live in `chaletteholdings/cr1`; the tests run on **Command Room Internal**, the plugin installed on the account the chats run on. Clear passes close on their own; anything that needs a person's eyes is surfaced, never closed.

The rules this skill follows are in `ISSUES.md` on cr1, section 12 (owner rulings, 2026-11-27, cr1#1911), and it meets the same bar as a person's test in cr1-test:

- **One bar for a pass:** every step passes 3 of 3 runs, each in a fresh chat, on the Internal release that contains the fix. Where the fix writes, the book's own record is read after the test.
- **A critical issue closes with no person only when two things hold:** this clean chat pass, and a code test in its fix (the closer looks for a test file in the fix's pull requests).
- **What is not clean goes to a person:** a flaky result (1 or 2 of 3), a by-hand check, or any doubt gets `needs review`.
- **Conduct:** the live folder and the connectors may be used. The only thing a test may send is a message between Matthew and Erick. A test set that names any other address is refused before it runs. A step that sends waits for an OK from the person whose account the run is on, and the rest of the run goes on meanwhile (owner ruling, 2026-11-30).

## 1. Who is running this

Work this out the way cr1-test does: `config/operator.local.json` first, then `gh api user --jq .login`, then the shared default. Say who in one line in the first reply. If none of the three can be read, say `FATAL: operator profile unreadable` in one line and ask once who is running it; never assume.

- **Matthew, or Erick** (the GitHub account `erick559`, read from the account, never from a person's word): everything below as written. Clear passes close. A close from Erick's run ends with how to reopen it.
- **Anyone else:** the same run, but nothing closes. `close.mjs` puts every clear pass on the review list as "ready to close; only Matthew's or Erick's run closes".

## 2. What this computer needs (once)

The scripts are in `scripts/` beside this file. Node 22 or later, the `gh` command signed in to an account that can read and write cr1 issues, and Python for the scrub.

1. **A Chrome window just for testing**, with its own profile and the DevTools port open. On Windows:
   `"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9333 --user-data-dir="%LOCALAPPDATA%\cr1-chat-test-chrome"`
   The person signs in to claude.ai in that window by hand, with the account that has Command Room Internal installed. Claude never types a password or a code.
2. **The folder link.** In that chat account, under + then Devices, this computer must show as connected (the Claude desktop app open on it, signed in to the same account), so a web chat can reach the Command Room folder. A chat that cannot reach it says so, and the scorer fails the step ("the chat did not reach the folder"). On the account, update the plugin until the version step names the Internal release: an account that was not updated answers with an older version and nothing closes.
3. **The settings file** `config/chat-test.local.json`: copy `config/chat-test.example.json` and fill it in. It is gitignored and never committed.
4. **The scrub terms file**, so closing comments can be checked: `python skills/cr1-scrub/scripts/scrub_scan.py terms --book "<the owner's Command Room folder>" > "<results_dir>/scrub_terms.txt"`, then point `scrub_terms` at it.

### Settings

| Key | What it is |
|---|---|
| `port` | Chrome's DevTools port (9333 by habit) |
| `account_label` | Text the account's menu button shows (its name and plan). The run stops if the browser is signed in to any other account. |
| `project_url` | Optional. The address of a claude.ai project to start every fresh chat in, in place of a plain new chat. A project with the folder attached names the folder for the chat, so a prompt need not carry the `{folder}` line. It does not remove the folder request. |
| `wait_for_person_s` | How long a step waits for a person to approve a permission request before it stops (0 by default: stop at once). The waiting does not count against the step's own time limit. |
| `runs` | How many times each step runs, each in a fresh chat. 3, the bar for a pass. |
| `test_recipients` | The only addresses a test may send to: Matthew's and Erick's. A test set that names any other address is refused. |
| `allow_folder` | The folder the tests work in, as the chat's computer names it. The script never approves a permission request: when a chat asks to use a folder, it reads which folder is asked for, records whether it is this one, and stops that step for a person. |
| `folder_label`, `computer_label` | How prompts name the folder and the computer (`{folder_label}`, `{computer}`) |
| `device` | This computer's name as the chat's + then Devices menu lists it. The runner ticks it in every new chat and stops if it reads "Not connected". |
| `stop_at_usage_percent` | The run stops before a chat once the page says weekly usage is at or above this (97 by default, the owner's ruling of 2026-11-28). |
| `expect_plugin` | The plugin that must answer, as the activity block names it: `command-room` for Internal |
| `release`, `release_sha` | The version installed on the chat account and the cr1 commit it was cut from. A fix outside that commit never closes. |
| `results_dir` | A private folder outside every repo: test sets, raw results, review lists |
| `scrub_terms` | The terms file from step 4 |
| `cr1_repo` | `chaletteholdings/cr1` |
| `starters_file` | Optional. The starter chats file the seat tester writes (numbered chats a person opened in the desktop app with the folder attached). When set, every fresh chat is the next unused starter chat instead of a new chat, so no folder request waits for a click. |
| `test_people` | The names a step's `outbound` may go to: Matthew and Erick. |

## 3. The run

### Step 1: pick the issues and write the test set

List the open cr1 issues waiting on a test: `gh api "repos/chaletteholdings/cr1/issues?state=open&labels=needs%20UAT&per_page=100"`, or the numbers Matthew names. For each one, read the issue and its latest fix comment, and write steps that check its acceptance checks in a chat. Save the set as `<results_dir>/sets/<YYYY-MM-DD>_<name>.json`, in the shape of `samples/sample_set.json`:

- The **first step is the version step** (`version_probe: true`, no issue): "which version am I on". Nothing closes unless that chat names `release`.
- A new chat names the folder with `{folder}`; never write a real path in a test set.
- `same_chat: true` continues the previous step's chat. If that chat did not finish, the step is skipped, never run in a fresh chat.
- `checks`: `answer_must` (every pattern), `answer_must_any` (at least one), `answer_must_not` (none). `(?i)` at the start ignores case. Patterns test wording only, so keep them loose.
- `manual` or `file_check`: what a person, or Claude reading the files, must confirm. A step with either is never a clear pass.
- `outbound`: a step that sends, replies, chases, forwards, invites or queues a draft to a mail tool carries `outbound: {"what": "a reply email", "to": "Erick"}`, to Matthew or Erick only. It runs only once that OK is given: until then it is recorded `waiting_ok`, the rest of its chat waits with it, and every other chat goes on. The OKs come in a file named by the `CR1_APPROVALS` environment variable (`{"approved": [step ids], "skipped": [step ids]}`). A prompt with a sending word and no `outbound` is refused before the run; one that only looks like it sends says why in `not_outbound`.
- `closes: true` only on steps that, together, cover **every** acceptance check of the issue. Without it, a pass still goes to the review list.

Take the issues labelled `test: chat` first; an issue with no `test:` label is yours to place (a typed prompt can show it, or it belongs to `test: page` or `test: person`). A test may write to the live folder when the issue needs it: name every row it writes "(delete me)" and give the step a `file_check`. Then say in one line which issues the set covers and go on.

### Step 2: confirm the seat, then preflight

Before anything runs, say in one line which account and which computer this run will use, read from the settings ("Running on the account labelled X, linked to the computer Y, expecting release Z"). If Matthew or Erick says that is the wrong one, stop and fix the settings first.

Then `node scripts/preflight.mjs <set>`. Every line must read ok. It checks that the browser is signed in to that account, that the account's computer shows as connected, and that the test set is valid. A failed line is fixed first; signing in, and opening the Claude desktop app on the computer so it connects, are the person's to do.

### Step 3: run

`node scripts/run.mjs <set> <results_dir>/<name>_results.json`, in the background: every step runs 3 times, each run in a fresh chat, and a run takes one to five minutes. It stops by itself on a usage limit (or once weekly usage reaches `stop_at_usage_percent`), a sign-in page, a human check, a missing message box, or `device_not_connected` (the computer reads "Not connected" in + then Devices: open the Claude desktop app on it, signed in to the same account), and says which; rerun the same command to resume. One run per chat account at a time, and never while another session drives the same Chrome.

### Step 4: read the activity

`node scripts/activity.mjs <results>`. It reopens each chat and expands every activity group, so the scorer can see which skill and plugin answered. The answer text alone never proves which plugin answered.

### Step 5: score

`node scripts/score.mjs <set> <results>`. One verdict per step (PASS means 3 of 3; FLAKY means 1 or 2 of 3; CHECK-BY-HAND; FAIL; NOT RUN) and one per issue:

- **CLEAR PASS**: every step passed, each answered by `expect_plugin`, no skill failed to load, and the set marks the steps as the whole acceptance check.
- **NEEDS EYES**: nothing failed, but a person must look.
- **FAIL** or **NOT RUN**.

**The book check.** Where a step has a `file_check`, read the book's own record yourself after the run (the main `events.jsonl` plus every `computers/*/events.jsonl`, and the entity file where the step names it), once for each run. Record what you found with `node scripts/record_book.mjs <results> <step id> <run> pass "<what the record shows>"` (or `fail`), then score again. A step that writes counts as passed only when every run has a recorded pass; a recorded fail fails it; one not recorded stays with a person.

### Step 6: close the clear passes

`node scripts/close.mjs <results>_scored.json` first, as a dry run. Then, when Matthew is running it, `--apply`. An issue closes only when it is a clear pass (3 of 3 on every step), the version step named the release, it is still open and carries no label that means a person decides (`test: person`, `owner feedback`, `blocked`, `needs evidence`, `question`; Matthew's own feedback closes only on his look, owner ruling 2026-12-02), every merged pull request that references it is inside `release_sha`, a critical issue's fix carries a code test, and the closing comment scans clean. The comment follows the house shape (Changed / Verified / Still needed) and never quotes the chat's answer. GitHub's state is read back after each close.

### Step 7: report

In chat, lead with the outcome: how many closed (with links) and how many need a person. Then the review list from `<results>_review.md`, one line per issue: the result, what to look at, and the chat link. Failures come first. For each issue on the list that is not a fail, add the label `needs review` and assign it to whoever started the run. Do not post failure write-ups to cr1 on your own; offer to, per issue, in cr1-test's fail shape.

No Slack message after a run (owner ruling, 2026-11-30, replacing the one of 2026-11-27): the result is on the issue, and on the testing desk when the seat tester runs this.

## 4. Rules

- Command Room Internal only. If the version step names another release, or another plugin answers, nothing closes.
- Never type a password, a code or a key.
- **Never approve a permission request.** A folder request, or any other "Allow" a chat shows, is the person's to click, and the chat's permission mode is the person's to set. The script stops the step as `needs_input` and says what is waiting. With `wait_for_person_s` set, it waits that long for a person at the screen to approve, then goes on by itself. There is no standing access for a typed chat in the browser (measured 2026-11-27): every new chat asks again, the request offers only "Allow for this session", and a chat started inside a project that has the folder attached still asks. So a run on a real folder needs a person at the screen to approve each chat.
- A test sends only to `test_recipients`. Test data written to a real book is named "(delete me)", announced before it is written and removed after.
- No client data leaves this computer: results stay in `results_dir`; comments carry step ids, verdicts and the release only.
- Never mark a test passed that did not run. A step that timed out, stopped at a folder request or was skipped is a FAIL or NOT RUN, and says so.

## 5. Known limits

- The scripts read claude.ai's page directly. If claude.ai changes its markup, preflight still passes but steps time out or the activity reads empty. Look at one chat by hand before trusting a run where everything failed the same way.
- Patterns are strict about wording. A FAIL that reads "answer lacks /x/" is often a right answer in other words; it stays a FAIL until a person looks.
- With two Command Room plugins on one account, skills from one can fail to load and the other answers silently (cr1#1534). The scorer catches this from the activity; it is why `expect_plugin` exists.
- Hub page tests and scheduled Maintenance runs cannot be driven from a chat. Leave those issues to cr1-test.
