#!/usr/bin/env python3
"""seat-tester (v0.13.0). Run: pytest tests/

1. The browser-free self-test passes (how tickets are sorted, what a sync changes, starter chats,
   the Hub's "(delete me)" rules, whose OK counts, the 85% line).
2. The settings file is never tracked and git ignores it; the committed example holds placeholders
   only, with the keys the skill's settings table names.
3. Nothing shipped with the skill carries a real folder path or an email address.
4. The Hub driver checks its rules before it touches the page, and approvals are counted from the
   run owner only.
"""

import json
import os
import re
import shutil
import subprocess

import pytest

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SKILL = os.path.join(REPO_ROOT, "chalette-dev", "skills", "seat-tester")
LOCAL_REL = "chalette-dev/config/seat-tester.local.json"
EXAMPLE_REL = "chalette-dev/config/seat-tester.example.json"


def _git(*args):
    return subprocess.run(["git", *args], cwd=REPO_ROOT, capture_output=True, text=True)


@pytest.mark.skipif(shutil.which("node") is None, reason="node is not on this computer")
def test_selftest_passes():
    r = subprocess.run(["node", "selftest.mjs"], cwd=os.path.join(SKILL, "scripts"), capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
    m = re.search(r"(\d+) checks passed", r.stdout)
    assert m and int(m.group(1)) >= 25, r.stdout


@pytest.mark.skipif(shutil.which("node") is None, reason="node is not on this computer")
@pytest.mark.parametrize("script", ["starters.mjs", "desk_sync.mjs", "hub.mjs", "seat_lib.mjs"])
def test_scripts_parse(script):
    r = subprocess.run(["node", "--check", script], cwd=os.path.join(SKILL, "scripts"), capture_output=True, text=True)
    assert r.returncode == 0, r.stderr


def test_local_settings_never_tracked():
    tracked = [p for p in _git("ls-files").stdout.splitlines() if os.path.basename(p) == "seat-tester.local.json"]
    assert not tracked, f"seat-tester.local.json must never be tracked: {tracked}"


def test_git_ignores_local_settings():
    assert _git("check-ignore", "-q", LOCAL_REL).returncode == 0, f"{LOCAL_REL} is not ignored"


def test_example_is_not_ignored():
    assert _git("check-ignore", "-q", EXAMPLE_REL).returncode == 1, f"{EXAMPLE_REL} is ignored; the rule is too broad"


def test_example_keys_match_the_settings_table():
    with open(os.path.join(REPO_ROOT, EXAMPLE_REL), encoding="utf-8") as f:
        ex = json.load(f)
    keys = {k for k in ex if not k.startswith("_")}
    with open(os.path.join(SKILL, "SKILL.md"), encoding="utf-8") as f:
        table = f.read().split("| Key | What it is |", 1)[1].split("\n\n", 1)[0]
    named = set(re.findall(r"`([a-z_0-9]+)`", table))
    assert keys == named, f"example and table differ: {keys ^ named}"


def test_example_holds_placeholders_only():
    with open(os.path.join(REPO_ROOT, EXAMPLE_REL), encoding="utf-8") as f:
        text = f.read()
    ex = json.loads(text)
    assert "@" not in text and "claude.ai/artifact" not in text
    for k in ("desk_url", "person", "hub_url"):
        assert ex[k].startswith("<") and ex[k].endswith(">"), f"{k} must be a <placeholder>"


def test_hub_driver_checks_its_rules_before_the_page():
    with open(os.path.join(SKILL, "scripts", "hub.mjs"), encoding="utf-8") as f:
        src = f.read()
    press = src.split('cmd === "press"', 1)[1]
    assert press.index("rowAllowsPress") < press.index("findPressTarget")
    add = src.split('cmd === "add"', 1)[1]
    assert add.index("addAllowed") < add.index("#fxAddText")


def test_skill_never_lets_the_tester_approve():
    with open(os.path.join(SKILL, "SKILL.md"), encoding="utf-8") as f:
        text = f.read()
    assert "never writes `approved` or `skipped` itself" in text
    assert "decidedBy" in text and "85%" in text and "No Slack message" in text


def _shipped():
    for root, _, files in os.walk(SKILL):
        for f in files:
            yield os.path.join(root, f)


@pytest.mark.parametrize("path", list(_shipped()), ids=lambda p: os.path.relpath(p, SKILL))
def test_no_real_path_or_address_shipped(path):
    with open(path, encoding="utf-8") as f:
        text = f.read()
    for bad in (r"[A-Za-z]:\\\\?Users\\\\?(?!sample)[A-Za-z]", r"/Users/(?!sample)[a-z]", r"OneDrive - ", r"[\w.]+@[\w-]+\.(com|net|org)", r"claude\.ai/artifact/[A-Za-z0-9]{10,}"):
        assert not re.search(bad, text), f"{os.path.relpath(path, SKILL)} carries /{bad}/"
