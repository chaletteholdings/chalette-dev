#!/usr/bin/env python3
"""cr1-chat-test (v0.11.0, chalette-dev#40). Run: pytest tests/

1. The browser-free self-test passes (folder check, prompt filling, test-set checks, scoring,
   the issue roll-up that decides what may close on its own).
2. The settings file is never tracked and git ignores it where the skill reads it; the
   committed example holds placeholders only, with the keys the skill's Settings table names.
3. Nothing shipped with the skill carries a real folder path or an email address.
"""

import json
import os
import re
import shutil
import subprocess

import pytest

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SKILL = os.path.join(REPO_ROOT, "chalette-dev", "skills", "cr1-chat-test")
LOCAL_REL = "chalette-dev/config/chat-test.local.json"
EXAMPLE_REL = "chalette-dev/config/chat-test.example.json"


def _git(*args):
    return subprocess.run(["git", *args], cwd=REPO_ROOT, capture_output=True, text=True)


@pytest.mark.skipif(shutil.which("node") is None, reason="node is not on this computer")
def test_selftest_passes():
    r = subprocess.run(["node", "selftest.mjs"], cwd=os.path.join(SKILL, "scripts"), capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
    m = re.search(r"(\d+) checks passed", r.stdout)
    assert m and int(m.group(1)) >= 30, r.stdout


def test_local_settings_never_tracked():
    tracked = [p for p in _git("ls-files").stdout.splitlines() if os.path.basename(p) == "chat-test.local.json"]
    assert not tracked, f"chat-test.local.json must never be tracked: {tracked}"


def test_git_ignores_local_settings():
    assert _git("check-ignore", "-q", LOCAL_REL).returncode == 0, f"{LOCAL_REL} is not ignored"


def test_example_is_not_ignored():
    assert _git("check-ignore", "-q", EXAMPLE_REL).returncode == 1, f"{EXAMPLE_REL} is ignored; the rule is too broad"


def test_example_keys_match_the_settings_table():
    with open(os.path.join(REPO_ROOT, EXAMPLE_REL), encoding="utf-8") as f:
        ex = json.load(f)
    keys = {k for k in ex if not k.startswith("_")}
    with open(os.path.join(SKILL, "SKILL.md"), encoding="utf-8") as f:
        table = f.read().split("### Settings", 1)[1].split("\n## ", 1)[0]
    named = set(re.findall(r"`([a-z_0-9]+)`", table.split("|---|---|", 1)[1]))
    assert keys <= named, f"keys in the example but not in the Settings table: {keys - named}"


def test_example_holds_placeholders_only():
    with open(os.path.join(REPO_ROOT, EXAMPLE_REL), encoding="utf-8") as f:
        text = f.read()
    ex = json.loads(text)
    assert "@" not in text
    for k in ("allow_folder", "release", "release_sha", "results_dir", "scrub_terms"):
        assert ex[k].startswith("<") and ex[k].endswith(">"), f"{k} must be a <placeholder>"


def _shipped():
    for root, _, files in os.walk(SKILL):
        for f in files:
            yield os.path.join(root, f)


@pytest.mark.parametrize("path", list(_shipped()), ids=lambda p: os.path.relpath(p, SKILL))
def test_no_real_path_or_address_shipped(path):
    with open(path, encoding="utf-8") as f:
        text = f.read()
    for bad in (r"[A-Za-z]:\\\\?Users\\\\?(?!sample)[A-Za-z]", r"/Users/(?!sample)[a-z]", r"OneDrive - ", r"[\w.]+@[\w-]+\.(com|net|org)"):
        assert not re.search(bad, text), f"{os.path.relpath(path, SKILL)} carries /{bad}/"
