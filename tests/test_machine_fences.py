#!/usr/bin/env python3
"""
Fences on this computer's settings file for cr1-start (v0.10.0). Run: pytest tests/

chalette-dev is a public repository. Each computer keeps its own
chalette-dev/config/machine.local.json (which computer it is, an account label, the roles
allowed there, local clone and workroom paths, its test slot). Those values are private, so:

1. machine.local.json is never tracked, and git ignores it at the path cr1-start writes.
2. The committed machine.example.json is not ignored, holds placeholders only (no email
   address, no absolute path), and carries exactly the keys cr1-start documents, so the
   example and the skill cannot drift apart.
"""

import json
import os
import re
import subprocess

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CONFIG_REL = "chalette-dev/config"
LOCAL_REL = f"{CONFIG_REL}/machine.local.json"
EXAMPLE_REL = f"{CONFIG_REL}/machine.example.json"
START_SKILL = os.path.join(REPO_ROOT, "chalette-dev", "skills", "cr1-start", "SKILL.md")

ROLES = {"coordinator", "builder", "reviewer", "architect"}
PATH_KEYS = ("cr1_clone", "chalette_dev_clone", "workroom")


def _git(*args):
    return subprocess.run(["git", *args], cwd=REPO_ROOT, capture_output=True, text=True)


def _example():
    with open(os.path.join(REPO_ROOT, EXAMPLE_REL), encoding="utf-8") as f:
        return json.load(f)


def _keys(d):
    return {k for k in d if not k.startswith("_")}


# ---- Fence 1: the local file is ignored and never tracked -----------------------------

def test_machine_local_json_not_tracked():
    listed = _git("ls-files").stdout.splitlines()
    assert listed, "git ls-files returned nothing; this fence cannot see the repo"
    tracked = [p for p in listed if os.path.basename(p) == "machine.local.json"]
    assert not tracked, f"machine.local.json must never be tracked. Tracked: {tracked}"


def test_git_ignores_machine_local_json_where_cr1_start_writes_it():
    result = _git("check-ignore", "-q", LOCAL_REL)
    assert result.returncode == 0, (
        f"{LOCAL_REL} is not ignored by .gitignore; a computer's private paths would be "
        "committed the first time someone runs git add ."
    )


def test_the_example_is_not_ignored():
    """Non-vacuity for the ignore rule: it must not be so broad that it hides the example."""
    assert _git("check-ignore", "-q", EXAMPLE_REL).returncode == 1, (
        f"{EXAMPLE_REL} is ignored; the ignore rule is too broad"
    )
    assert EXAMPLE_REL in _git("ls-files").stdout.splitlines(), (
        f"{EXAMPLE_REL} is not tracked; git add it so the shape ships with the plugin"
    )


# ---- Fence 2: the example holds placeholders only, in cr1-start's shape --------------

def test_example_has_no_email_address():
    with open(os.path.join(REPO_ROOT, EXAMPLE_REL), encoding="utf-8") as f:
        text = f.read()
    assert "@" not in text, "machine.example.json must not carry an email address"


def test_example_paths_are_placeholders_not_real_folders():
    ex = _example()
    for key in PATH_KEYS:
        value = ex[key]
        assert value.startswith("~/") or (value.startswith("<") and value.endswith(">")), (
            f"{key}: {value!r}. Example paths are ~/ paths or <placeholders>, never a real "
            "absolute folder (a home folder name is private)"
        )
        assert not re.match(r"^(/|[A-Za-z]:)", value), f"{key}: absolute path {value!r}"


def test_example_roles_are_known_roles():
    roles = set(_example()["roles"])
    assert roles and roles <= ROLES, f"unknown roles {sorted(roles - ROLES)}"


def _documented_shape():
    """The keys of the JSON block in cr1-start's 'This computer's file' section."""
    with open(START_SKILL, encoding="utf-8") as f:
        text = f.read()
    for block in re.findall(r"```json\n(.*?)```", text, re.S):
        try:
            data = json.loads(block)
        except ValueError:
            continue
        if isinstance(data, dict) and "computer" in data:
            return _keys(data)
    return None


def test_example_keys_match_what_cr1_start_documents():
    documented = _documented_shape()
    assert documented, (
        "cr1-start/SKILL.md has no ```json block with a 'computer' key; the machine file's "
        "shape must be documented there for this fence to compare against"
    )
    assert _keys(_example()) == documented, (
        f"machine.example.json keys {sorted(_keys(_example()))} differ from cr1-start's "
        f"{sorted(documented)}. Change both in the same pull request."
    )
