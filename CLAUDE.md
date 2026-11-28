# chalette-dev: working on the Command Room 1 dev skills

This repo holds the Command Room 1 dev toolkit for the owner and the team (`chaletteholdings/cr1`): the four team skills (cr1-report, cr1-scrub, cr1-test, cr1-desk), the six build skills (cr1-start, cr1-board, cr1-handoff, cr1-review, cr1-spec, cr1-current) and the method they read (`docs/BUILD_METHOD.md`, with the context hand-off in `docs/SESSION_HANDOFF.md`), the battery and its suites, and the skill-building tools. Contractors run the toolkit on synthetic fixtures only. Read `README.md` first.

## Rules

- **No client data, ever.** No real client, prospect, family member or any real person, and no money figure, in any file, commit, issue or pull request. Sample names only. Run cr1-scrub on anything before it goes up.
- **The skills are plain English on purpose.** SKILL.md is the product; keep it readable by a non-technical owner. Scripts only where a result must be exact (the scrub).
- **One change per pull request.** Matthew merges. This repo's own version and CHANGELOG go in the same pull request. (That rule is for this repo only; in cr1 a pull request never touches the version or CHANGELOG, which are set at release.)
- **Never commit** `config/operator.local.json`, `config/scrub.local.json` or `config/machine.local.json`. The tests fail if the first or the last is tracked.
- **Descriptions say when to fire.** Keep each under 980 characters (the test enforces it), and update `evals/triggers.json` when triggers change.
- **Keep `scrub_scan.py`'s `terms` and `scan` commands stable.** cr1's pre-commit guard calls them from `~/repos/chalette-dev/chalette-dev/skills/cr1-scrub/scripts/scrub_scan.py`.
- No em dashes and no exclamation marks in skill text.

## Checks before a pull request

`pytest tests/` passes, the diff scans clean with cr1-scrub, and the CHANGELOG says what changed and what was verified.

Building from an issue is cr1-build, a project skill inside the cr1 repo. Command Room 2 was retired on 2026-10-22; these skills were its cr2-* skills until v0.8.0.
