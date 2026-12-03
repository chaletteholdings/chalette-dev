"""The critical-only rule is a mechanism at report time, not a sentence in ISSUES.md (v0.9.7).

Owner ruling 2026-11-06 (cr1 ISSUES.md sections 7 and 12, cr1 PR #855): the tracker keeps
only critical tickets, and a merged fix is tested by use. A ticket is critical only if it
can (1) write the wrong thing to a book or lose data, (2) send or draft without the owner's
word or to the wrong person, (3) expose client or personal information, or (4) stop the Hub
or Maintenance. This file pins that the skills carry the rule as steps, so a ruling without a
published mechanism cannot drift back into prose.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SKILLS = ROOT / "chalette-dev" / "skills"

FOUR_TESTS = ("Wrong write or data loss", "Send without the owner's word", "information exposed",
              "Hub or Maintenance stops")
# Three weights since 2026-11-27 (cr1#1911): build it (normal), keep it for later (backlog), or drop it.
THE_QUESTION = "This does not meet the four tests. Build it, keep it for later, or drop it?"


def _skill(name):
    return (SKILLS / name / "SKILL.md").read_text(encoding="utf-8")


def _triggers(name):
    return json.loads((SKILLS / name / "evals" / "triggers.json").read_text(encoding="utf-8"))


# ---- cr1-report: judge at filing, label critical with its reason, ask only outside the rule ----

def test_report_judges_every_report_against_the_four_tests():
    text = _skill("cr1-report")
    judge = text[text.index("## 1a. Critical, normal or backlog"):text.index("## 2. Gather")]
    for name in FOUR_TESTS:
        assert name in judge, name
    assert "label `critical`" in judge
    assert "**Critical:** can close the wrong commitment" in judge
    assert "Ask nothing" in judge


def test_report_asks_one_question_only_outside_the_rule():
    text = _skill("cr1-report")
    judge = text[text.index("## 1a. Critical, normal or backlog"):text.index("## 2. Gather")]
    assert THE_QUESTION in judge
    assert "label `backlog`" in judge and "no milestone" in judge
    assert "Exactly one of the three labels" in judge


def test_report_files_the_labels_it_decided():
    text = _skill("cr1-report")
    file_step = text[text.index("## 6. Confirm, then file"):text.index("## 7. Reply")]
    assert "`critical`" in file_step and "`backlog`" in file_step
    assert "-f \"labels[]=critical\"" in file_step


# ---- cr1-test: a person's test is owed only on a critical fix; backlog review closes the rest ----

def test_what_needs_me_lists_only_critical_fixes():
    text = _skill("cr1-test")
    queue = text[text.index("## 1. \"What needs me\""):text.index("## 2. Prepare one test")]
    assert "labels=critical,needs%20UAT" in queue
    assert "without `critical`" in queue


def test_backlog_review_lists_old_backlog_tickets_to_close():
    text = _skill("cr1-test")
    review = text[text.index("## 7. Backlog review"):]
    assert "labels=backlog" in review
    assert "30 days" in review
    assert "state_reason=not_planned" in review
    assert "never close" in review  # a team member lists and tags, Matthew closes


def test_backlog_review_is_a_trigger_case():
    cases = _triggers("cr1-test")
    assert "backlog review" in cases["should_trigger"]
    assert "backlog review" not in cases["should_not_trigger"]
    frontmatter = _skill("cr1-test").split("\n---\n", 1)[0]
    assert "'backlog review'" in frontmatter  # the description routes on it


# ---- the train merge script reads the label too, never guesses ----

def test_merge_script_sets_needs_uat_only_on_critical():
    script = (ROOT / "docs" / "trains" / "merge_pr.sh").read_text(encoding="utf-8")
    assert "if has critical; then" in script and 'grep -qxF -e "$@"' in script
    assert "state_reason=completed" in script
    # the label line sits inside the critical branch, after the merge
    gate = script.index("LB=$(gh api repos/$R/issues/$I/labels")
    assert script.index("merge_method") < gate < script.index("if has critical; then") < script.index("labels[]=needs UAT") < script.index("\nelse\n")


def test_merge_script_keeps_owner_feedback_open():
    """Owner ruling 2026-12-02: the owner's own feedback closes on his look, not on merge."""
    script = (ROOT / "docs" / "trains" / "merge_pr.sh").read_text(encoding="utf-8")
    fb = script.index("elif has 'owner feedback'; then")
    close_branch = script.index("\nelse\n", fb)
    branch = script[fb:close_branch]
    assert "labels[]=needs UAT" in branch
    assert "assignees[]=chaletteholdings" in branch
    assert "state=closed" not in branch
    # the owner feedback branch comes after the merge and before the branch that closes
    assert script.index("merge_method") < fb < script.index("state_reason=completed")
    # a critical issue that is also owner feedback is assigned to the owner too
    crit = script.index("if has critical; then")
    assert "assignees[]=chaletteholdings" in script[crit:fb]


# ---- the merge script, run for real against a stand-in for gh ----

_FAKE_GH = r"""#!/bin/bash
echo "$*" >> "$FAKE_LOG"
case "$*" in
  *"/pulls/"*"/merge"*) echo "abcdef1234567890" ;;
  *"/pulls/"*"-q .head.sha"*) echo "headsha" ;;
  *"/pulls/"*"-q .title"*) echo "Fix the theme on return" ;;
  *"check-runs"*) echo "1 0" ;;
  *"actions/runs"*) echo "mainsha success" ;;
  *"/labels -q .[].name"*) [ "$FAKE_LABELS" = FAIL ] && { echo "HTTP 502" >&2; exit 1; }; printf '%b\n' "$FAKE_LABELS" ;;
  *) echo ok ;;
esac
"""
_FAKE_GIT = r"""#!/bin/bash
case " $* " in " rev-parse "*|" merge-base "*) echo same ;; esac
"""


def _run_merge(tmp_path, labels):
    import os, subprocess
    bin_ = tmp_path / "bin"; bin_.mkdir()
    for name, body in (("gh", _FAKE_GH), ("git", _FAKE_GIT), ("python", "#!/bin/bash\nexit 0\n")):
        f = bin_ / name; f.write_text(body); f.chmod(0o755)
    home = tmp_path / "home"; (home / "repos" / "cr1-canonical").mkdir(parents=True)
    train = tmp_path / "train"; (train / "v").mkdir(parents=True); (train / "terms.txt").write_text("")
    log = tmp_path / "gh.log"
    env = dict(os.environ, PATH=f"{bin_}:/usr/bin:/bin", HOME=str(home), TRAIN_DIR=str(train),
               FAKE_LOG=str(log), FAKE_LABELS=labels)
    r = subprocess.run(["bash", str(ROOT / "docs" / "trains" / "merge_pr.sh"), "77", "2410"],
                       env=env, capture_output=True, text=True, timeout=30)
    return r, (log.read_text() if log.exists() else ""), (train / "ledger.txt")


def test_merge_script_never_closes_when_the_labels_cannot_be_read(tmp_path):
    r, calls, ledger = _run_merge(tmp_path, "FAIL")
    assert "/merge" in calls, "the merge itself went through"
    assert "state=closed" not in calls and "Closed on merge" not in calls
    assert r.returncode == 7 and "left open" in r.stdout
    assert "labels unreadable" in ledger.read_text()


def test_merge_script_run_keeps_owner_feedback_open_and_closes_an_ordinary_fix(tmp_path):
    (tmp_path / "a").mkdir(); (tmp_path / "b").mkdir()
    r, calls, ledger = _run_merge(tmp_path / "a", "bug\\nnormal\\nowner feedback")
    assert r.returncode == 0, r.stdout + r.stderr
    assert "state=closed" not in calls
    assert "labels[]=needs UAT" in calls and "assignees[]=chaletteholdings" in calls
    posted = (ledger.parent / "vv.md").read_text()
    assert posted.startswith("**Please look at it.**") and "Fix the theme on return" in posted
    r, calls, _ = _run_merge(tmp_path / "b", "bug\\nnormal")
    assert r.returncode == 0, r.stdout + r.stderr
    assert "state=closed" in calls and "needs UAT" not in calls

def test_no_other_close_path_takes_owner_feedback():
    """Owner ruling 2026-12-02: the chat tester holds it whatever its settings, and Erick's own close skips it."""
    close = (ROOT / "chalette-dev" / "skills" / "cr1-chat-test" / "scripts" / "close.mjs").read_text(encoding="utf-8")
    hold = close[close.index("const HOLD_LABELS"):close.index("\n", close.index("const HOLD_LABELS"))]
    assert '"owner feedback"])]' in hold, "added after the settings list, so a settings file cannot drop it"
    test = (ROOT / "chalette-dev" / "skills" / "cr1-test" / "SKILL.md").read_text(encoding="utf-8")
    erick = test[test.index("**Erick's clean pass:**"):test.index("Then put `Tested by Erick`")]
    assert "Never on an `owner feedback` issue" in erick


def test_pins_can_fail():
    """Non-vacuity: the same checks reject a skill that carries the rule as prose only."""
    prose = "The tracker keeps only critical tickets. Everything else closes."
    assert THE_QUESTION not in prose and "label `critical`" not in prose
