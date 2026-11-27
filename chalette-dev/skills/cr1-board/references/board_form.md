# The state board: form and rules

The state board is one open issue on chaletteholdings/cr1. Its body is the form below and nothing else. It answers seven questions on one screen: what is on main, what is on Internal, where the client repos are, what a person has tested, who is coordinating, what is in flight, and what waits on Matthew. Everything longer lives elsewhere and is linked: the work list and claims on the control issue, the waiting tests on the pinned Test queue issue, a programme's slices and decisions on its own tracking issue.

The board is the one table for these facts. Other notes cite it, with the time they read it, instead of copying its numbers.

## The form

Copy everything between the two lines. Replace every `<...>`. A row with nothing to say keeps its row and says "none".

---

**State board** · read at <YYYY-MM-DD HH:MM> PT by the <role> on <computer> · main `<short sha>`
Kept with cr1-board. The coordinator updates it; say "where are we" in any chat to read it. Matthew may edit it by hand, and the next update reads it fresh.

| | Now | From |
|---|---|---|
| **Main** | v<X.Y.Z> at `<short sha>` (release PR #<n>). <n> merges since the last full battery on main (run <id>, <green or red>). On main but on no press yet: <items, or none found> | version file at `<sha>`; run <id> |
| **Internal** | v<X.Y.Z> at `<short sha>`, promoted <YYYY-MM-DD HH:MM> PT. Mac battery run <id>, <n> of <n> green. Fleet check <n> files pass | the promote's own output, on #<n> |
| **Client repos** | <n> on v<X.Y.Z>, <n> on v<X.Y.Z>; <n> outside the registry. Last fan-out <YYYY-MM-DD>, on Matthew's word | fleet check of <YYYY-MM-DD> |
| **Tested by a person** | Since v<X.Y.Z>: <nothing, or the passes by issue>. Waiting: <n> `needs UAT` (<n> `critical`), <n> `ready to close`. Live list: #<test queue> | label counts at <HH:MM> |
| **Owed by Matthew** | <the tests of his own that hold the next fan-out, by issue; or none> | <the ruling or issue that says so> |
| **Coordinator** | <computer>, <account label> account, lease since <HH:MM> PT, last beat <HH:MM> PT; or no lease held | the newest lease, beat or release comment |

**In flight** (at most six; the work list and claims stay on #<control issue>)

| What | Who, where | State | Next step |
|---|---|---|---|
| <issue, PR or train> | <role and name>, <computer> | <status word>, head `<short sha>` | <one line> |

**Waiting on Matthew** (at most five; each keeps its default until he answers in his own words)

- <Q-id or #issue>: <the question in one line>. Default until then: <what the build assumes>.

**Next up**, in the coordinator's order: 1. <...> 2. <...> 3. <...>

**Parked:** <n>, each with what a next attempt needs written on its issue: #<n>, #<n>.

**Detail:** <links to programme tracking issues>. Latest hand-over: <file name only, and its written time>.

<details><summary>Done (newest first)</summary>

- <YYYY-MM-DD>: <what closed>, <its evidence>

</details>

_No client, personal or money information._

---

## Status words

For issues and pieces of work, the house set from cr1 `ISSUES.md` section 9: reported, reproduced, fix implemented, verified, awaiting UAT, blocked.

For everything else on the board:

| Word | Means |
|---|---|
| open | an issue's or pull request's GitHub state, or a question with no answer yet |
| not started | nobody has claimed it |
| held | waits on a named question, person or input |
| parked | set aside by a named ruling or decision; what a next attempt needs is written on its issue |
| owed | a step a named person or role must do |
| not run | a check or probe with no result on record |
| answered | a question Matthew has answered in his own words |

## Rules

1. **Read the clock first** (`date`) and put that time in the first line. Never a time from memory.
2. **Every line names its evidence:** a commit, a run id, an issue or pull request number, or a file. Mark an inference as one.
3. **Tested needs a person's pass,** in the form of cr1 `ISSUES.md` section 12. A session's reading on a seat, a green check or a battery is not a person's test.
4. **Shipped needs a press.** A feature is on the board as shipped only when the page control or caller that reaches it is found. Built and unreached goes on "on main but on no press yet".
5. **A question is never shown as decided** until Matthew answers in his own words. Each shows the default the build assumes until then.
6. **A coordinator or architect decision is marked reversible** and is never listed as an owner ruling.
7. **Client repos by count and version only.** Never a repo name, a client code, a registry entry or a person outside the team.
8. **Counts and a link for waiting tests.** Never rebuild the list the Test queue issue already holds.
9. **The queue stays on the control issue.** The board shows what is in flight, not the whole work list.
10. **One screen.** At most six lines in flight, five questions, three next-up lines. Longer detail goes on a programme's tracking issue, linked.
11. **Closed rows move to the Done block,** newest first. Keep the last twenty; older ones are in the issue's edit history.
12. **Nothing private.** No workroom path, session id, user folder or hand-over contents. A hand-over is named by its file name only.
13. **Scrub before every edit** with cr1-scrub, and keep the footer line.
14. **Never overwrite another edit.** Re-read the body right before writing; if its update time moved, fold the change in.

## When to update

The coordinator updates the board after each of these, and at least once a working day while builders run.

| Event | Change on the board |
|---|---|
| A release merges to main | Main: version, sha, release PR. Reset the merges-since-battery count only when a full battery on main runs |
| A full battery on main finishes | Main: its run id and result. A red result also goes in flight as the fix, first |
| A promote to Internal | Internal: version, Internal commit, time, battery run, fleet check count. Tested: refresh the counts |
| A client fan-out (Matthew's word only) | Client repos: counts per version, read back from the fleet check. Never a name |
| A person's pass or fail comment | Tested: the item moves, or stays with the failure noted |
| Matthew answers a question | Waiting on Matthew: the item leaves, quoted in Done with his words and the ruling number cr1-current gave it; every default that rested on it is changed |
| Work starts, is parked, or a pull request opens or merges | In flight, Next up and Parked |
| A hand-over is written | Detail: the latest hand-over's file name and time |
| A coordinator lease is taken, moved or released | Coordinator: computer, account label, lease time; or no lease held |

## Where the facts come from

Read with whatever GitHub access the chat has. In Claude Code these are the commands; a chat with a GitHub connector reads the same things through it.

| Fact | How to read it |
|---|---|
| Main's head and version | `git -C <cr1 clone> fetch origin main`, then `git rev-parse --short origin/main` and `git show origin/main:command-room/.claude-plugin/plugin.json`; or `gh api repos/chaletteholdings/cr1/commits/main --jq .sha` |
| Merges since the last full battery | `gh run list --repo chaletteholdings/cr1 --workflow battery.yml --branch main --limit 5`, then `git log --oneline <that run's sha>..origin/main` |
| Open pull requests | `gh pr list --repo chaletteholdings/cr1 --state open --json number,title,headRefOid,isDraft,labels` |
| Branch heads in flight | `git ls-remote origin 'refs/heads/train/*'` and the branches named on the control issue |
| Waiting tests | `gh issue list --repo chaletteholdings/cr1 --state open --label "needs UAT" --limit 500 --json number,labels` (count, and count those also `critical`); the same with `ready to close`; the Test queue issue for the link |
| Internal | the promote's own output, as posted on the release's issues or recorded in the hand-over: Internal commit, battery run id, fleet check count. Never promote to find out |
| Client repos | the fleet check (`scripts/verify_fleet.py` in cr1) from the last promote, and the CHANGELOG's promote lines. It reads registered repos only, so repos outside the registry are counted from their registry pull requests |
| A person's tests | pass and fail comments on the issues (cr1 `ISSUES.md` section 12), and each release's "Known open" list in `command-room/CHANGELOG.md` |
| Questions and rulings | the decision sheet's Q entries, and the rulings file's "in force now" page in the workroom (kept by cr1-current), plus the latest hand-over for rulings made today |
| The coordinator lease | the newest lease, beat or release comment on the board issue, or on the control issue if the board has none: `gh issue view <n> --repo chaletteholdings/cr1 --comments`. Its wording and stale rule are cr1-start's |
