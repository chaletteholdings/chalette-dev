# chalette-dev: the Command Room dev toolkit

New to the team? Start with [docs/TEAM_GUIDE.md](docs/TEAM_GUIDE.md). What is in every repo you can open: [docs/REPO_GUIDE.md](docs/REPO_GUIDE.md). Brand and positioning during the rebrand: [docs/POSITIONING_AND_BRAND_SHEET.md](docs/POSITIONING_AND_BRAND_SHEET.md). How we build Command Room (the roles, the loop, the artifacts, and how knowledge stays current): [docs/BUILD_METHOD.md](docs/BUILD_METHOD.md). How a chat passes its work on before its context window fills: [docs/SESSION_HANDOFF.md](docs/SESSION_HANDOFF.md). Setting up the three computers, with the Nov 11 rules kept for history: [docs/trains/THREE_COMPUTER_PLAYBOOK.md](docs/trains/THREE_COMPUTER_PLAYBOOK.md).

The skills the owner and the team share to report, scrub, test and plan work on Command Room 1 (`chaletteholdings/cr1`, branch `main`). Install this plugin and both of you work the same way.

As of v0.8.0 (2026-10-22) the skills target cr1. Command Room 2 was retired that day, and as of v0.8.2 nothing in this plugin files on it or names its repository.

## The four team skills

| Skill | Say | What it does |
|---|---|---|
| `cr1-report` | "report this", "file a bug", "spec it" | Turns the chat where something broke, or an idea, into one GitHub issue on cr1: facts tagged by source, severity, a "for whoever fixes it" block, a build brief for features. |
| `cr1-scrub` | "scrub this", "scrub the repo" | Keeps client names, personal information and money figures out of the repo. Builds the name list fresh from your own book. |
| `cr1-test` | "what needs me", "test #N" | Your acceptance test on a fix: a short script, the original failure run 3 times, the result posted to the issue. |
| `cr1-desk` | "what's pending to build", "get #N ready" | Everything pending in plain language from the client's side, and a short multiple-choice briefing that becomes the build brief. |

## The chat test (v0.12.0)

| Skill | Say | What it does |
|---|---|---|
| `cr1-chat-test` | "run the chat tests", "chat-test #N", "run the browser tests" | The acceptance test without a person at the keyboard. Writes a test set from the cr1 issues waiting on a test, types each prompt into a real claude.ai chat through a test Chrome on the Command Room Internal plugin, reads which skill and plugin answered, and scores every step. Clear passes close on cr1 with the evidence; everything else comes back as one review list. Runs in Claude Code on a computer with Chrome and Node. Its settings live in `chalette-dev/config/chat-test.local.json`, never committed; `chat-test.example.json` shows the shape. |

## The seat tester (v0.13.0)

| Skill | Say | What it does |
|---|---|---|
| `seat-tester` | "start my tester", "seat test my list", "stop my tester", "sync the testing desk" | Each person's own tester for the Seat Testing Desk, a shared claude.ai page where Matthew and Erick sort the tickets waiting on a test and press Start. It tests their list on their own account and live book, in numbered starter chats they open in the desktop app (1 to 30, the number as the only message), and on their Hub page, pressing buttons only on its own "(delete me)" items. Sends wait on the desk for that person's OK while other tickets go on. Results go on the desk and the ticket; it stops at 85% of weekly usage. Uses cr1-chat-test's scripts for the chats. Its settings live in `chalette-dev/config/seat-tester.local.json`, never committed. |

## The build skills (v0.10.0, cr1-handoff v0.11.0)

Six skills run the build itself, so nobody writes a start prompt by hand. All six read one method, [docs/BUILD_METHOD.md](docs/BUILD_METHOD.md), and each does one job.

| Skill | Say | What it does |
|---|---|---|
| `cr1-start` | "start coordinator", "start builder", "start reviewer for PR #N", "start architect", "set up this computer", "what can this computer run" | Starts a role in a fresh chat from one phrase. Reads this computer's settings, checks usage, git, the latest hand-over and the state board, then says in a few lines what it picks up. One coordinator at a time. Each role's standing instructions are in `cr1-start/references/`. |
| `cr1-board` | "where are we", "update the state board", "hand over", "I'm near my limit", "what's on main", "what's on Internal" | The one-minute state: main, Internal, the client repos by count and version (never by name or repo), what a person has tested, what is in flight, and the questions waiting on Matthew. It is kept on the state board issue on cr1 once Matthew says to file it; until then cr1-board answers from live reads and says so. "hand over" writes the hand-over note and ends with the exact line the next chat needs. |
| `cr1-handoff` | "check my context", "start the next coordinator", "builder handoff" | Passes a chat's work on before its context window fills ([docs/SESSION_HANDOFF.md](docs/SESSION_HANDOFF.md)). The coordinator reads the gauge at every milestone, keeps the hand-over current from about 70 percent with dated Updates, and at about 85 percent starts "Coordinator N+1" itself, then the switch: every builder told, one coordinator at a time, never between a review line and its gate result. A builder writes a short note at about 80 percent and the coordinator picks its successor. |
| `cr1-review` | "review this plan", "pressure-test this spec", "audit this plan", "adversarial review of" | The adversarial review, in three sizes: quick, standard and full. Full runs only on Matthew's word and after a usage check. Every output names the commit it read, and findings are filed in the ledger form. |
| `cr1-spec` | "spec R2", "write the spec for #N", "spec this release", "turn this ruling into a spec" | Writes a spec in the S-form: the outcome, what Matthew sees, what is out of scope, the pieces for builders with their acceptance tests, and what must never break. Decisions and open questions are kept apart. A critic reads it, it is revised, and it is listed in its pack's index. |
| `cr1-current` | "record this ruling", "Matthew ruled", "recheck the findings", "what's gone stale", "after the release", "close findings for vX" | Keeps what we know current. Numbers each ruling and updates every spec and issue it touches the same day, bannering what it replaces. Rechecks the findings against the code (`scripts/recheck_pins.py`) and flips their status at each release. |

**The usual day, for Matthew.** Every build role runs in a Claude Code chat on the computer that runs it (the desktop app's Code tab, or from the phone, that computer's Remote Control session), never in a web or phone chat with no GitHub. On a computer for the first time, say "set up this computer" once. After that, open a fresh chat and say "start coordinator" or "start builder". When a chat nears its limit, say "hand over": it ends with the line to say in the next chat. "where are we" answers from any build chat. Each start pulls the chalette-dev clone, so the method is current; the skills themselves change only when the plugin is updated on that account (Setup step 2).

Each computer's settings (which computer it is, the roles allowed on it, where its clones and the private workroom folder are) live in `chalette-dev/config/machine.local.json`, which is never committed. `chalette-dev/config/machine.example.json` shows the shape with placeholder values.

## The toolkit (moved in from the owner's plugin, v0.9.0)

Every skill below opens with the team fence: a contractor runs it on the synthetic fixtures or a copied test brain only, never a real client folder, and never ships or promotes. Release and promote stay in the owner's private plugin.

| Skill | Say | What it does |
|---|---|---|
| `battery` | "run the battery", "battery --quick", "battery --ship" | The whole Command Room test battery in tiers, one GREEN, HOLD or RED verdict. Was `cr-test`; renamed so it never collides with `cr1-test`. |
| `bug-regression-suite` | "run the regression suite" | Replays every bug ever found to prove none came back; an adversarial mode on top. |
| `synthetic-workspace-runtime-test` | "run the synthetic workspace test" | Builds a fake executive's workspace from fixtures and runs the product against it. |
| `cross-skill-interaction-test` | "run the cross-skill test" | Checks skills do not break each other across time. |
| `scale-stress-test` | "run the scale test" | Checks the helpers degrade gracefully on a very large workspace. |
| `ship-readiness-gate` | "ship readiness", "post-push verify" | The unattended is-this-safe-to-promote verdict after a push. Verifies only; it never ships. |
| `cr-skill-builder` | "new CR skill", "audit this skill" | Builds or audits a Command Room skill with the house contract enforced. |
| `skill-creator` | "create a skill", "improve this skill" | General skill writing, evals and description tuning. |
| `skill-generator` | "generate a skill for [project]" | A project-scoped skill for one client or workstream. |
| `regenerate-skill` | "regenerate [skill]" | Rebuilds a generated skill when its template changes, keeping the customizations. |
| `preview-command-room-widget` | "internal: preview widget [name]" | Renders a widget before it ships. |

Building from an issue is `cr1-build`, a project skill inside the cr1 repo itself. It runs a fresh-context reviewer before it opens a pull request. In cr1 the auto-merge gate merges a pull request once its review line and the Mac quick check are green (cr1 `ISSUES.md` section 10, cr1#1370); a pull request that changes the gate's own guards or the client registry is merged by a person. Versions and the CHANGELOG in cr1 are set only at release. The coordinator cuts a release and promotes it to Command Room Internal without asking once the Mac full battery is green at the release commit (standing owner rulings of 2026-11-24), and a client repo gets it only on Matthew's word, each time ([BUILD_METHOD.md](docs/BUILD_METHOD.md), the loop).

## Who decides

Each skill works out who is running it in this order: a gitignored `config/operator.local.json` when present (Matthew's says `"operator": "m"`), then the GitHub account the session posts as (`chaletteholdings` is Matthew, `erick559` is Erick, any other account is another team member under their own name), then the committed `chalette-dev/config/operator.json` (Erick's profile). The GitHub check is what lets web and phone chats, which never have the local file, know Matthew. The skill says who it took you for in its first reply.

- **Matthew** decides what is ready to build, merges this repo's pull requests, and closes an issue on a passing test. In cr1 he merges only what the auto-merge gate may not: changes to the gate's own guards and to the client registry.
- **Erick, and anyone else on the team,** gets the same steps, with those decisions turned into proposals tagged for Matthew, under their own name.

## Setup

1. Clone: `git clone https://github.com/chaletteholdings/chalette-dev ~/repos/chalette-dev` (cr1's commit guard looks for the scrub script there).
2. Install the plugin in the Claude app from this repo, on every Claude account a build chat runs on (each account keeps its own plugins), and update it there after each new version.
3. Matthew only, optional: add `chalette-dev/config/operator.local.json` with `{"operator": "m", "operator_name": "Matthew"}`. Not needed when your GitHub account is signed in; it only matters on a computer where it isn't.
4. Optional, each person: `chalette-dev/config/scrub.local.json` with private lists for the scrub (format at the top of `skills/cr1-scrub/scripts/scrub_scan.py`). Never commit it.
5. In your cr1 clone, switch on the scrub guard that runs before every commit: `git config core.hooksPath command-room/.githooks` and `git config scrub.book "<book folder>"`.
6. Each computer that runs a build role, once: in a fresh chat, say "set up this computer". It asks a few plain questions and writes `chalette-dev/config/machine.local.json`. Never commit it.

## Checks

`pytest tests/` (also on every push): the committed operator profile stays the contractor default with exactly the two keys the skills read and the local overlay is never tracked; `quick_validate` on every skill (`scripts/quick_validate.py`, vendored from Anthropic's skill-creator, Apache 2.0); the description budget on every skill and on both manifests; the cr1 target guard (no CR2-only text left in the skills); the scrub script on sample books; the test-log prompt; the per-computer `config/machine.local.json` is never tracked and the committed example holds placeholders only (`tests/test_machine_fences.py`); the pin recheck script on a sample git history (`tests/test_recheck_pins.py`); the train playbook and the old prompts carry their banners (`tests/test_train_rules.py`). Each skill has `evals/triggers.json`: phrases that should start it and near misses that should not. The evals are not run by the tests yet.
