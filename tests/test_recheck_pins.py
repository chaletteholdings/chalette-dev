#!/usr/bin/env python3
"""cr1-current's pin recheck (v0.10.0): every status, every citation form, every pin form.

A tiny git repo is built in a temp folder with two commits, the pin and the target. The
notes that cite it live outside the repo, the way a workroom's findings do. Sample file
names only in this file. Run: pytest tests/test_recheck_pins.py
"""

import importlib.util
import json
import os
import pathlib
import subprocess
import sys

import pytest

SCRIPT = (pathlib.Path(__file__).resolve().parent.parent / "chalette-dev" / "skills" / "cr1-current"
          / "scripts" / "recheck_pins.py")

_spec = importlib.util.spec_from_file_location("recheck_pins", SCRIPT)
rp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(rp)


def _lines(prefix, n):
    return "".join(f"{prefix}{i}\n" for i in range(1, n + 1))


def _env(home):
    """Keep the temp repo away from this computer's own git config (signing, hooks, diff tools)."""
    env = dict(os.environ)
    gitconfig = home / "gitconfig"
    gitconfig.write_text("", encoding="utf-8")
    env.update(HOME=str(home), GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=str(gitconfig))
    return env


def _git(repo, env, *args):
    return subprocess.run(
        ["git", "-c", "user.name=sample", "-c", "user.email=sample", "-c", "commit.gpgsign=false",
         *args],
        cwd=repo, env=env, capture_output=True, text=True, check=True,
    ).stdout.strip()


def _write(root, rel, text):
    p = root / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8")


@pytest.fixture
def history(tmp_path):
    """(repo, env, pin sha, target sha) for a two-commit history with one of each change."""
    home = tmp_path / "home"
    home.mkdir()
    env = _env(home)
    repo = tmp_path / "repo"
    repo.mkdir()
    _git(repo, env, "init", "-q")

    _write(repo, "src/stable.py", _lines("s", 10))
    _write(repo, "src/shift.py", _lines("h", 10))
    _write(repo, "src/edit.py", _lines("e", 10))
    _write(repo, "src/grow.py", _lines("g", 10))
    _write(repo, "src/gone.py", _lines("x", 10))
    _write(repo, "docs/old_name.txt", _lines("o", 6))
    _write(repo, "lib/a/util.py", _lines("a", 3))
    _write(repo, "lib/b/util.py", _lines("b", 3))
    _git(repo, env, "add", "-A")
    _git(repo, env, "commit", "-q", "--no-verify", "-m", "pin")
    pin = _git(repo, env, "rev-parse", "HEAD")

    # Three new lines at the top: everything in shift.py moves down by three.
    _write(repo, "src/shift.py", "new1\nnew2\nnew3\n" + _lines("h", 10))
    # Line 4 rewritten in place: lines 3 to 5 changed, line 8 stays where it was.
    _write(repo, "src/edit.py", _lines("e", 10).replace("e4\n", "e4 rewritten\n"))
    # One line put between lines 5 and 6.
    _write(repo, "src/grow.py", _lines("g", 10).replace("g5\n", "g5\ng5b\n"))
    _git(repo, env, "rm", "-q", "src/gone.py")
    _git(repo, env, "mv", "docs/old_name.txt", "docs/new_name.txt")
    _git(repo, env, "add", "-A")
    _git(repo, env, "commit", "-q", "--no-verify", "-m", "target")
    target = _git(repo, env, "rev-parse", "HEAD")

    # The working tree is never read: an uncommitted edit must not change any answer.
    _write(repo, "src/stable.py", "not committed\n")
    return repo, env, pin, target


def _run(env, *args):
    return subprocess.run([sys.executable, str(SCRIPT), *map(str, args)],
                          env=env, capture_output=True, text=True, encoding="utf-8")


def _rows(env, *args):
    result = _run(env, "--json", *args)
    assert result.returncode in (0, 1), result.stderr
    return {r["citation"]: r for r in json.loads(result.stdout)["rows"]}, result.returncode


EVERY_STATUS = """# Sample findings

- F-1 src/stable.py:3 holds.
- F-2 shift.py:5-6 holds.
- F-3 `src/edit.py` lines 3 to 5 and edit.py:8 hold.
- F-4 src/gone.py:2 holds.
- F-5 grow.py:4-7, grow.py:2 and grow.py line 9 hold.
- F-6 docs/old_name.txt:2 holds.
- F-7 util.py:1, nothere.py:3 and src/stable.py:40 hold.
"""


def test_each_status(tmp_path, history):
    repo, env, pin, target = history
    notes = tmp_path / "notes.md"
    notes.write_text(EVERY_STATUS, encoding="utf-8")
    rows, code = _rows(env, "--repo", repo, "--pin", pin, "--target", target, notes)

    expect = {
        "src/stable.py:3": ("unchanged", "src/stable.py:3"),
        "shift.py:5-6": ("moved", "src/shift.py:8-9"),
        "src/edit.py:3-5": ("changed", "near src/edit.py:3-5"),
        "edit.py:8": ("unchanged", "src/edit.py:8"),
        "src/gone.py:2": ("missing", ""),
        "grow.py:4-7": ("changed", "near src/grow.py:4-8"),
        "grow.py:2": ("unchanged", "src/grow.py:2"),
        "grow.py:9": ("moved", "src/grow.py:10"),
        "docs/old_name.txt:2": ("moved", "docs/new_name.txt:2"),
        "util.py:1": ("unresolved", ""),
        "nothere.py:3": ("unresolved", ""),
        "src/stable.py:40": ("unresolved", ""),
    }
    assert set(rows) == set(expect), sorted(rows)
    for citation, (status, now) in expect.items():
        assert (rows[citation]["status"], rows[citation]["now"]) == (status, now), (citation, rows[citation])
    assert "renamed from docs/old_name.txt" in rows["docs/old_name.txt:2"]["note"]
    assert "2 files end with this name" in rows["util.py:1"]["note"]
    assert "not in the repo" in rows["nothere.py:3"]["note"]
    assert "10 lines" in rows["src/stable.py:40"]["note"]
    assert rows["src/stable.py:3"]["source"].endswith("notes.md:3")
    assert code == 1


def test_three_citation_forms_and_near_misses():
    text = (
        "a/b/one.py:123 and two.py:120-140 and three.py lines 120 to 140.\n"
        "four.md line 7, `five.html` (lines 3-5 and 9-11), six.py:10\u201312, seven.py:5:2\n"
        "Not citations: 12:30, v6.12.5:3, PG:1200-1300, https://example.com:443/x.py:3\n"
    )
    got = [(c["cited"], c["start"], c["end"]) for c in rp.find_citations(text)]
    assert got == [
        ("a/b/one.py", 123, 123), ("two.py", 120, 140), ("three.py", 120, 140),
        ("four.md", 7, 7), ("five.html", 3, 5), ("five.html", 9, 11), ("six.py", 10, 12),
        ("seven.py", 5, 5),
    ]


def test_recheck_note_form_and_its_near_miss():
    note = rp.find_citations("y.py:3 (5-6 at abcdef1) and z.py:4\n")
    assert note[0]["newer"] == (5, 6, "abcdef1") and note[1]["newer"] is None
    assert note[1]["line_pins"] == [], "a recheck note's sha is not a line pin"
    plain = rp.find_citations("x.py lines 6-9 and 14-18 (repo at abcdef1)\n")
    assert [c["newer"] for c in plain] == [None, None]
    assert plain[0]["line_pins"] == ["abcdef1"]


def test_pin_from_a_base_line(tmp_path, history):
    repo, env, pin, target = history
    notes = tmp_path / "spec.md"
    notes.write_text(f"**Base: sample main v1.0 (`{pin[:7]}`).**\n\nThe cite: shift.py:5-6.\n",
                     encoding="utf-8")
    rows, _ = _rows(env, "--repo", repo, "--target", target, notes)
    assert rows["shift.py:5-6"]["status"] == "moved"
    assert rows["shift.py:5-6"]["pin"] == pin[:10]


def test_pin_from_an_at_line(tmp_path, history):
    repo, env, pin, target = history
    notes = tmp_path / "map.md"
    notes.write_text(f"Read from code at {pin[:9]}.\n\n- shift.py:5-6\n", encoding="utf-8")
    rows, _ = _rows(env, "--repo", repo, "--target", target, notes)
    assert rows["shift.py:5-6"]["status"] == "moved"


def test_an_at_sha_on_the_citations_own_line_wins(tmp_path, history):
    repo, env, pin, target = history
    notes = tmp_path / "ledger.md"
    notes.write_text(f"Base: sample main (`{target[:7]}`)\n\n"
                     f"- shift.py:5-6 at {pin[:7]}\n"
                     f"- shift.py:2\n", encoding="utf-8")
    rows, _ = _rows(env, "--repo", repo, "--target", target, notes)
    assert rows["shift.py:5-6"]["status"] == "moved", "the same-line pin was ignored"
    assert rows["shift.py:2"]["status"] == "unchanged", "the Base pin (the target) should apply"


def test_a_recheck_note_is_checked_from_its_own_sha_and_only_for_its_citation(tmp_path, history):
    """cr1-current writes `file.py:120-140 (131-151 at <sha>)` beside a moved citation."""
    repo, env, pin, target = history
    notes = tmp_path / "ledger.md"
    notes.write_text(f"Base: sample main (`{pin[:7]}`)\n\n"
                     f"- shift.py:5-6 (8-9 at {target[:7]}) and grow.py:9\n", encoding="utf-8")
    rows, _ = _rows(env, "--repo", repo, "--target", target, notes)
    assert rows["shift.py:5-6"]["status"] == "unchanged", rows["shift.py:5-6"]
    assert rows["shift.py:5-6"]["now"] == "src/shift.py:8-9"
    assert "recheck note" in rows["shift.py:5-6"]["note"]
    assert rows["grow.py:9"]["status"] == "moved", "the note's sha leaked into another citation's pin"

    no_base = tmp_path / "no_base.md"
    no_base.write_text(f"- shift.py:5-6 (8-9 at {target[:7]})\n\nRead at {pin[:7]}.\n\n- grow.py:9\n",
                       encoding="utf-8")
    rows, _ = _rows(env, "--repo", repo, "--target", target, no_base)
    assert rows["grow.py:9"]["status"] == "moved", "the note's sha was taken as the file's pin"

    forced, _ = _rows(env, "--repo", repo, "--pin", pin, "--target", target, notes)
    assert forced["shift.py:5-6"]["status"] == "moved", "--pin checks the range as first written"


def test_the_pin_flag_overrides_the_file(tmp_path, history):
    repo, env, pin, target = history
    notes = tmp_path / "ledger.md"
    notes.write_text(f"Base: sample main (`{target[:7]}`)\n\n- shift.py:5-6\n", encoding="utf-8")
    rows, _ = _rows(env, "--repo", repo, "--pin", pin, "--target", target, notes)
    assert rows["shift.py:5-6"]["status"] == "moved"


def test_alias_reads_a_maps_folder_keys(tmp_path, history):
    repo, env, pin, target = history
    notes = tmp_path / "map.md"
    notes.write_text("- S/shift.py:5-6\n- REPO/src/stable.py:3\n- S/a/util.py:1\n", encoding="utf-8")
    plain, _ = _rows(env, "--repo", repo, "--pin", pin, "--target", target, notes)
    assert {r["status"] for r in plain.values()} == {"unresolved"}, "keys are never guessed"

    rows, _ = _rows(env, "--repo", repo, "--pin", pin, "--target", target,
                    "--alias", "S/=src/", "--alias", "REPO/=", "--alias", "S/a/=lib/a/", notes)
    assert rows["S/shift.py:5-6"]["status"] == "moved"
    assert rows["S/shift.py:5-6"]["now"] == "src/shift.py:8-9"
    assert rows["REPO/src/stable.py:3"]["status"] == "unchanged"
    assert rows["S/a/util.py:1"]["path"] == "lib/a/util.py", "the longest FROM is tried first"

    bad = _run(env, "--repo", repo, "--pin", pin, "--target", target, "--alias", "S/", notes)
    assert bad.returncode == 2 and "FROM=TO" in bad.stderr


def test_no_pin_is_unresolved_not_guessed(tmp_path, history):
    repo, env, _pin, target = history
    notes = tmp_path / "nopin.md"
    notes.write_text("- src/stable.py:3\n- at deadbee there is no such commit\n", encoding="utf-8")
    rows, code = _rows(env, "--repo", repo, "--target", target, notes)
    assert rows["src/stable.py:3"]["status"] == "unresolved"
    assert "no pin" in rows["src/stable.py:3"]["note"]
    assert code == 1


def test_exit_codes_and_markdown_table(tmp_path, history):
    repo, env, pin, target = history
    calm = tmp_path / "calm.md"
    calm.write_text("- src/stable.py:3\n- edit.py:8\n", encoding="utf-8")
    ok = _run(env, "--repo", repo, "--pin", pin, "--target", target, calm)
    assert ok.returncode == 0, ok.stdout + ok.stderr
    lines = ok.stdout.splitlines()
    assert lines[0] == "| Where cited | Citation | Pin | Status | Now | Note |"
    assert lines[1] == "|---|---|---|---|---|---|"
    assert sum(1 for ln in lines if ln.startswith("| ") and "unchanged" in ln) == 2
    assert "2 citation(s) checked" in ok.stdout and "2 unchanged" in ok.stdout

    moved = tmp_path / "moved.md"
    moved.write_text("- shift.py:5-6\n", encoding="utf-8")
    assert _run(env, "--repo", repo, "--pin", pin, "--target", target, moved).returncode == 1

    bad = _run(env, "--repo", repo, "--pin", pin, "--target", "no-such-ref", calm)
    assert bad.returncode == 2 and "not a commit" in bad.stderr
    assert _run(env, "--repo", tmp_path / "not-a-repo", "--pin", pin, calm).returncode == 2
    assert _run(env, "--repo", repo, "--pin", pin, tmp_path / "missing.md").returncode == 2

    helped = _run(env, "--help")
    assert helped.returncode == 0 and "--pin" in helped.stdout and "--target" in helped.stdout


def test_default_target_is_origin_main_and_folders_are_read(tmp_path, history):
    repo, env, pin, target = history
    folder = tmp_path / "pack"
    (folder / "_maps").mkdir(parents=True)
    (folder / "S1_sample.md").write_text("- src/stable.py:3\n", encoding="utf-8")
    (folder / "_maps" / "01_map.md").write_text("- shift.py:5-6\n", encoding="utf-8")
    (folder / "ignored.txt").write_text("- shift.py:1\n", encoding="utf-8")

    no_remote = _run(env, "--repo", repo, "--pin", pin, folder)
    assert no_remote.returncode == 2 and "origin/main" in no_remote.stderr

    _git(repo, env, "update-ref", "refs/remotes/origin/main", target)
    rows, code = _rows(env, "--repo", repo, "--pin", pin, folder)
    assert set(rows) == {"src/stable.py:3", "shift.py:5-6"}
    assert rows["shift.py:5-6"]["status"] == "moved" and code == 1


def test_output_is_deterministic(tmp_path, history):
    repo, env, pin, target = history
    notes = tmp_path / "notes.md"
    notes.write_text(EVERY_STATUS, encoding="utf-8")
    first = _run(env, "--repo", repo, "--pin", pin, "--target", target, notes).stdout
    second = _run(env, "--repo", repo, "--pin", pin, "--target", target, notes).stdout
    assert first == second and first.count("\n") > 10


@pytest.mark.parametrize("start,end,hunks,expect", [
    # Insertion right before the range shifts it; insertion right after the last line does not.
    (5, 6, [(4, 0, 5, 2)], (False, 7, 8)),
    (5, 6, [(6, 0, 7, 2)], (False, 5, 6)),
    # Insertion between two cited lines touches the range.
    (5, 6, [(5, 0, 6, 1)], (True, 5, 7)),
    # A single cited line can never be split by an insertion.
    (5, 5, [(5, 0, 6, 3)], (False, 5, 5)),
    # Deleting two lines above moves it up; deleting the cited line itself touches it.
    (10, 10, [(3, 2, 2, 0)], (False, 8, 8)),
    (10, 12, [(12, 1, 11, 0)], (True, 10, 11)),
    # A same-size rewrite above leaves the numbers where they were.
    (8, 8, [(4, 1, 4, 1)], (False, 8, 8)),
    # Insertion at the very top of the file.
    (1, 2, [(0, 0, 1, 3)], (False, 4, 5)),
])
def test_map_range(start, end, hunks, expect):
    assert rp.map_range(start, end, hunks) == expect


def test_parse_hunks_reads_default_counts():
    diff = b"@@ -4 +4 @@\n-e4\n+e4 rewritten\n@@ -7,0 +8,2 @@\n+a\n+b\n"
    assert rp.parse_hunks(diff) == [(4, 1, 4, 1), (7, 0, 8, 2)]


# ---- Forms found on the real review maps (2026-11-27) ----------------------------------

def test_pin_from_a_build_header_line(tmp_path, history):
    """Review maps name their pin as 'Build: cr1 main vX, commit <sha>'."""
    repo, env, pin, target = history
    for header in (f"Build: sample main v1.2.3, commit {pin[:7]} (read-only checkout)",
                   f"**Build:** sample main v1.2.3, commit {pin[:7]}",
                   f"Build checked against: sample main v1.2.3, commit {pin[:7]}",
                   f"- Build read: sample main, commit {pin[:7]}"):
        notes = tmp_path / "map.md"
        notes.write_text(f"# Map\n\n{header}\n\n- shift.py:5-6\n", encoding="utf-8")
        rows, _ = _rows(env, "--repo", repo, "--target", target, notes)
        assert rows["shift.py:5-6"]["status"] == "moved", header


def test_a_bare_commit_sha_is_a_file_pin(tmp_path, history):
    repo, env, pin, target = history
    notes = tmp_path / "map.md"
    notes.write_text(f"Read on the day, from commit {pin[:9]}.\n\n- src/stable.py:3\n", encoding="utf-8")
    rows, code = _rows(env, "--repo", repo, "--target", target, notes)
    assert rows["src/stable.py:3"]["status"] == "unchanged" and code == 0


KEYED = """# Map

Build: sample main, commit {pin}

| Short name | File |
|---|---|
| SH | `src/shift.py` (10 lines, read whole) |
| ED | `/home/reader/checkouts/sample-read/src/edit.py` |
| L/ | `lib/a/` |
| NOTE | `notes/handover.md` (a workroom note) |

Citation key: **GR** = `src/grow.py`, **ST** = `src/stable.py`

- SH:5-6 and ED:8 hold; ED:3-5 too.
- GR:4-7, ST:3 and L/util.py:1 hold.
- NOTE:12 is a note, not code.
- XX:5 is undeclared and never read, and ASH:5 is a different word.
"""


def test_declared_keys_are_read(tmp_path, history):
    repo, env, pin, target = history
    notes = tmp_path / "map.md"
    notes.write_text(KEYED.format(pin=pin[:7]), encoding="utf-8")
    rows, code = _rows(env, "--repo", repo, "--target", target, notes)
    assert rows["SH:5-6"]["status"] == "moved" and rows["SH:5-6"]["now"] == "src/shift.py:8-9"
    assert rows["ED:8"]["status"] == "unchanged", "an absolute declared path matches the file it ends with"
    assert rows["ED:3-5"]["status"] == "changed"
    assert rows["GR:4-7"]["status"] == "changed"
    assert rows["ST:3"]["status"] == "unchanged"
    assert rows["L/util.py:1"]["path"] == "lib/a/util.py", "a folder key works like --alias"
    assert rows["NOTE:12"]["status"] == "outside"
    assert not any(c.startswith(("XX:", "ASH:")) for c in rows), "undeclared keys are never read"
    assert sum(1 for c in rows if c.startswith("SH:")) == 1
    assert code == 1


def test_outside_alone_passes_and_the_key_flag_wins(tmp_path, history):
    repo, env, pin, target = history
    notes = tmp_path / "map.md"
    notes.write_text(f"Base: sample ({pin[:7]})\n\n| NOTE | `notes/handover.md` |\n\n"
                     "- NOTE:3 and ST:3\n", encoding="utf-8")
    rows, code = _rows(env, "--repo", repo, "--target", target, notes)
    assert list(rows) == ["NOTE:3"] and code == 0, "outside never fails a run; ST is undeclared here"

    rows, code = _rows(env, "--repo", repo, "--target", target,
                       "--key", "ST=src/stable.py", "--key", "NOTE=src/shift.py", notes)
    assert rows["ST:3"]["status"] == "unchanged"
    assert rows["NOTE:3"]["status"] == "moved", "the command line wins over the file's table"

    bad = _run(env, "--repo", repo, "--target", target, "--key", "st=src/stable.py", notes)
    assert bad.returncode == 2 and "KEY=path" in bad.stderr


def test_a_relative_path_never_matches_by_its_ending(tmp_path, history):
    """Only an absolute declared path is matched to the repo file it ends with."""
    repo, env, pin, _target = history
    assert rp.Repo(str(repo)).resolve(pin, "ELSEWHERE/src/stable.py")[0] is None
    assert rp.Repo(str(repo)).resolve(pin, "/x/y/src/stable.py")[0] == "src/stable.py"
    assert rp.Repo(str(repo)).resolve(pin, "C:\\x\\src\\stable.py")[0] == "src/stable.py"


def test_workroom_files_are_outside_not_unresolved(tmp_path, history):
    repo, env, pin, target = history
    workroom = tmp_path / "workroom"
    (workroom / "notes").mkdir(parents=True)
    (workroom / "notes" / "plan.md").write_text("a plan\n", encoding="utf-8")
    notes = tmp_path / "findings.md"
    notes.write_text(f"Base: sample ({pin[:7]})\n\n- notes/plan.md:1 and src/stable.py:3 and notes/gone.md:2\n",
                     encoding="utf-8")
    rows, code = _rows(env, "--repo", repo, "--target", target, notes)
    assert rows["notes/plan.md:1"]["status"] == "unresolved" and code == 1, "no --workroom, no guess"
    rows, code = _rows(env, "--repo", repo, "--target", target, "--workroom", workroom, notes)
    assert rows["notes/plan.md:1"]["status"] == "outside"
    assert rows["notes/gone.md:2"]["status"] == "unresolved", "only a file that is really there"
    assert rows["src/stable.py:3"]["status"] == "unchanged"
    assert code == 1
