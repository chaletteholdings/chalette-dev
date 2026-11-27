#!/usr/bin/env python3
"""Recheck the code citations in findings, specs and maps against a later commit.

Usage:
  python recheck_pins.py [--repo PATH] [--pin COMMIT] [--target COMMIT]
                         [--alias FROM=TO ...] [--json] FILE_OR_FOLDER [FILE_OR_FOLDER ...]

A finding, a spec or a review map cites code by line, in any of these forms:

  path/to/file.py:123          one line
  file.py:120-140              a range (a bare file name is matched by its path ending)
  file.py lines 120 to 140     the words form; also "line 12", "lines 3-5 and 9-11"
  H:1534-1542                  a declared short key for a file (see "Keys" below)

Those numbers were true at one commit, the pin. This script asks git what happened to
each cited range between the pin and the target (default origin/main) and gives each one
a status:

  unchanged   the same lines at the same numbers in the same file
  moved       the cited lines are untouched, but they now sit at other numbers or in a
              renamed file; the Now column gives the new place
  changed     a commit between pin and target touched at least one cited line, or put a
              new line inside the range; the Now column gives where they now sit, roughly
  missing     the file is gone at the target and git found no rename
  outside     a declared key names a file that is not in this repo (a note, a handover,
              a platform file), or a cited path is a file in the --workroom folder; it is
              listed and counted but never checked
  unresolved  the citation cannot be checked: the file is not in the repo at the pin,
              several files end with that name, the line is past the end of the file,
              or no pin was found

Where the pin comes from, per citation, first match wins:
  1. --pin, for every citation in every file;
  2. a recheck note right after the citation, the form cr1-current writes beside a
     moved citation: file.py:120-140 (131-151 at <sha>). The newer range is checked
     from that sha, and the note's sha is never used for any other citation;
  3. "at <sha>" on the same line as the citation (the closest one);
  4. a header line in the file: "Base: ... (<sha>)", "Build: cr1 main v6.12.4, commit
     <sha>", "Build checked against: ..."; the first sha on the first such line that names
     a commit here;
  5. "commit <sha>" anywhere in the file, then the first "at <sha>" anywhere.
A sha counts only when it names a commit in --repo. With --pin, recheck notes are
ignored and the range as first written is checked.

A map that writes a short key for a folder (S/sample_module.py:28 for a file in
command-room/shared/scripts) is read with --alias S/=command-room/shared/scripts/, and a
key for the repo root with --alias REPO/= . Each --alias replaces a leading FROM with TO
before the file is looked up; the Citation column keeps what the note wrote. A key is
never guessed: without its --alias the citation is unresolved.

Keys. A map may name a whole file by a short upper-case key and cite it as KEY:123 or
KEY:120-140. The key must be declared, in one of three ways, or its citations are not
read at all:
  - a table row in the file whose first cell is the key and whose second cell starts
    with the path in backticks:  | H | `command-room/shared/scripts/cockpit_helpers.py` |
    (a key that ends in "/" names a folder and works like an --alias);
  - an inline list:  Citation key: **H** = `path`, **P** = `path`;
  - --key H=path on the command line, which wins over the file.
A declared path may be absolute (a reader's own checkout): it is matched to the repo
file whose path it ends with. Declarations count only in the file that makes them.

Review findings also cite the private notes they read (plan.md:12, a hand-over's line).
Pass --workroom FOLDER and a cited path that is not in the repo but is a file under that
folder is reported as outside instead of unresolved.

Exact and deterministic: it reads git objects only (never the working tree, so line
endings on a Windows clone do not matter), diffs with fixed options, and never fetches.
Run "git fetch" in the repo first if origin/main should be current.

Output: a Markdown table on stdout, then a one-line count. --json prints the same rows
as JSON instead.

Exit codes: 0 when every citation is unchanged or outside (or none were found); 1 when
any is moved, changed, missing or unresolved; 2 on a usage error (not a git repo, a pin or
target that is not a commit, no input files).

Standard library only. Python 3.8 or later.
"""

import argparse
import json
import os
import re
import subprocess
import sys

STATUSES = ("unchanged", "moved", "changed", "missing", "unresolved", "outside")
# Statuses that never fail the run: outside was never a code pin in this repo.
PASSING = ("unchanged", "outside")

# ---- Citation forms -------------------------------------------------------------------

# A path ends in a file name with an extension that has a letter in it, so times (12:30),
# versions (v6.12.5) and citation keys (PG:1234) are never taken for files. The look-behind
# keeps a match from starting in the middle of a longer path, a URL or a package name.
_PATH = r"(?<![\w./\\:@-])(?P<path>(?:[\w.-]+/)*[\w-][\w.-]*\.[A-Za-z][A-Za-z0-9]{0,7})"
_DASH = "(?:-|\u2013)"
_COLON = r"`?:(?P<c1>\d+)(?:" + _DASH + r"(?P<c2>\d+))?(?!\d)"
_RANGE_SEP = r"(?:\s*" + _DASH + r"\s*|\s+to\s+)"
_LIST_SEP = r"(?:\s*,\s*(?:and\s+)?|\s+and\s+)"
_WORDS = (
    r"`?(?:\s*\(\s*|,?\s+)lines?\s+"
    r"(?P<w>\d+(?:" + _RANGE_SEP + r"\d+)?(?:" + _LIST_SEP + r"\d+(?:" + _RANGE_SEP + r"\d+)?)*)"
    r"(?!\d)"
)

# Pin forms. A sha may end a sentence ("read at abc1234."), but not run on into a word or
# a version ("abcdef1.2").
_SHA = r"[0-9a-f]{7,40}"
_SHA_END = r"(?!\w|\.\w)"
AT_SHA_RE = re.compile(r"\bat\s+[`(]?(" + _SHA + r")" + _SHA_END)
BASE_LINE_RE = re.compile(r"\b(?:Base|Build)\b[A-Za-z ]{0,30}:")
COMMIT_SHA_RE = re.compile(r"\bcommit\s+[`(]?(" + _SHA + r")" + _SHA_END)
SHA_TOKEN_RE = re.compile(r"(?<![\w.])(" + _SHA + r")" + _SHA_END)

# The recheck note cr1-current writes beside a moved citation: file.py:120-140 (131-151 at
# abc1234). The newer range and its sha travel together and belong to that citation only.
_NEWER = (r"(?P<newer>\s*\(\s*(?:lines?\s+)?(?P<n1>\d+)(?:" + _RANGE_SEP + r"(?P<n2>\d+))?"
          r"\s+at\s+`?(?P<nsha>" + _SHA + r")`?\s*\))?")
CITATION_RE = re.compile(_PATH + r"(?:" + _COLON + r"|" + _WORDS + r")" + _NEWER)
_ONE_RANGE_RE = re.compile(r"(\d+)(?:" + _RANGE_SEP + r"(\d+))?")


def _pair(a, b):
    start = int(a)
    end = int(b) if b else start
    return (start, end) if start <= end else (end, start)


def _ranges(match):
    """The (start, end) line ranges one citation match names, start <= end."""
    if match.group("c1"):
        return [_pair(match.group("c1"), match.group("c2"))]
    return [_pair(a, b) for a, b in _ONE_RANGE_RE.findall(match.group("w"))]


def _clean_path(path):
    while path.startswith(("./", "../")):
        path = path.split("/", 1)[1]
    return path


def _blank_recheck_notes(line, matches):
    """The line with every recheck note blanked, so its sha is never read as a line or file pin."""
    for m in reversed(matches):
        if m.group("nsha"):
            a, b = m.span("newer")
            line = line[:a] + " " * (b - a) + line[b:]
    return line


def find_citations(text):
    """Every citation in a Markdown text, as dicts.

    Keys: line_no, col, cited, start, end (the range as written), line_pins (shas from
    "at <sha>" on the same line, closest first) and newer ((start, end, sha) from a recheck
    note, or None). One dict per range, so "a.py lines 3-5 and 9-11" gives two. A recheck
    note is used only on a single-range citation.
    """
    found = []
    for line_no, line in enumerate(text.splitlines(), 1):
        matches = list(CITATION_RE.finditer(line))
        bare = _blank_recheck_notes(line, matches)
        at_hits = [(m.start(1), m.group(1)) for m in AT_SHA_RE.finditer(bare)]
        seen = set()
        for m in matches:
            cited = _clean_path(m.group("path"))
            ranges = _ranges(m)
            newer = None
            if m.group("nsha") and len(ranges) == 1:
                newer = _pair(m.group("n1"), m.group("n2")) + (m.group("nsha"),)
            line_pins = [sha for _, _, sha in sorted((abs(pos - m.start()), pos, sha) for pos, sha in at_hits)]
            for start, end in ranges:
                key = (cited, start, end)
                if key in seen or start < 1:
                    continue
                seen.add(key)
                found.append({"line_no": line_no, "col": m.start(), "cited": cited,
                              "start": start, "end": end, "line_pins": line_pins, "newer": newer})
    return found


def pin_candidates(text):
    """File-level pin candidates in priority order: Base: or Build: header lines, then
    'commit <sha>', then 'at <sha>'."""
    base, commit, at = [], [], []
    for line in text.splitlines():
        line = _blank_recheck_notes(line, list(CITATION_RE.finditer(line)))
        if BASE_LINE_RE.search(line):
            base.extend(SHA_TOKEN_RE.findall(line))
        commit.extend(COMMIT_SHA_RE.findall(line))
        at.extend(AT_SHA_RE.findall(line))
    return base + commit + at


# ---- Declared keys ---------------------------------------------------------------------

_KEY = r"[A-Z][A-Z0-9]{0,7}"
_KEY_ROW_RE = re.compile(r"^\s*\|\s*`?(?P<key>" + _KEY + r"/?)`?\s*\|\s*`(?P<path>[^`\s]+)`")
_KEY_INLINE_RE = re.compile(r"\*\*(?P<key>" + _KEY + r"/?)\*\*\s*=\s*`(?P<path>[^`\s]+)`")


def declared_keys(text):
    """({file key: path}, [(folder key, path)]) declared in one Markdown text."""
    files, folders = {}, {}
    for line in text.splitlines():
        hits = list(_KEY_INLINE_RE.finditer(line))
        row = _KEY_ROW_RE.match(line)
        if row:
            hits.append(row)
        for m in hits:
            key, path = m.group("key"), m.group("path")
            if key.endswith("/"):
                folders.setdefault(key, path if path.endswith("/") else path + "/")
            elif re.search(r"\.[A-Za-z][A-Za-z0-9]{0,7}$", path):
                files.setdefault(key, path)
    return files, sorted(folders.items())


def find_key_citations(text, keys):
    """Every KEY:N or KEY:N-M citation for a declared key, as citation dicts."""
    if not keys:
        return []
    names = "|".join(re.escape(k) for k in sorted(keys, key=len, reverse=True))
    key_re = re.compile(r"(?<![\w./\\:@-])(?P<key>" + names + r"):(?P<a>\d+)(?:" + _DASH
                        + r"(?P<b>\d+))?(?![\d.]\d|\w)")
    found, seen = [], set()
    for line_no, line in enumerate(text.splitlines(), 1):
        bare = _blank_recheck_notes(line, list(CITATION_RE.finditer(line)))
        at_hits = [(m.start(1), m.group(1)) for m in AT_SHA_RE.finditer(bare)]
        for m in key_re.finditer(line):
            start, end = _pair(m.group("a"), m.group("b"))
            key = (line_no, m.group("key"), start, end)
            if key in seen or start < 1:
                continue
            seen.add(key)
            line_pins = [sha for _, _, sha in sorted((abs(pos - m.start()), pos, sha) for pos, sha in at_hits)]
            found.append({"line_no": line_no, "col": m.start(), "cited": keys[m.group("key")],
                          "key": m.group("key"), "start": start, "end": end,
                          "line_pins": line_pins, "newer": None})
    return found


# ---- The line arithmetic, from git diff -U0 hunks --------------------------------------

HUNK_RE = re.compile(rb"^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@")


def parse_hunks(diff_bytes):
    """(old_start, old_count, new_start, new_count) for each hunk, in order."""
    hunks = []
    for raw in diff_bytes.splitlines():
        m = HUNK_RE.match(raw)
        if m:
            os_, oc, ns, nc = m.groups()
            hunks.append((int(os_), 1 if oc is None else int(oc),
                          int(ns), 1 if nc is None else int(nc)))
    return hunks


def map_range(start, end, hunks):
    """Where old lines start..end sit after the hunks, and whether a hunk touched them.

    Returns (touched, new_start, new_end). With -U0, a hunk of old count 0 is a pure
    insertion after old line old_start; it touches the range only when it lands between
    two cited lines (start <= old_start < end). A hunk with old count > 0 replaces old
    lines old_start..old_start+old_count-1 and touches the range when the two overlap.
    When touched, new_start and new_end say roughly where the cited block now sits.
    """
    shift = 0
    grow = 0
    touched = False
    for os_, oc, _ns, nc in hunks:
        if oc == 0:
            if os_ < start:
                shift += nc
            elif os_ < end:
                touched = True
                grow += nc
        else:
            last = os_ + oc - 1
            if last < start:
                shift += nc - oc
            elif os_ <= end:
                touched = True
                grow += nc - oc
    new_start = start + shift
    new_end = max(new_start, end + shift + grow)
    return touched, new_start, new_end


# ---- Git, read-only --------------------------------------------------------------------

class GitError(Exception):
    pass


class Repo:
    """Read-only access to one repo's objects, with every answer cached."""

    DIFF_OPTS = ["--no-color", "--no-ext-diff", "--no-textconv", "--text",
                 "--diff-algorithm=myers", "--indent-heuristic", "-U0"]

    def __init__(self, path):
        self.path = path
        self._commits = {}
        self._trees = {}
        self._by_name = {}
        self._renames = {}
        self._hunks = {}
        self._lines = {}
        try:
            self._git("rev-parse", "--git-dir")
        except GitError:
            raise GitError(f"not a git repository: {path}")

    def _git(self, *args):
        cmd = ["git", "-C", self.path, "-c", "core.quotepath=false"] + list(args)
        try:
            p = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        except OSError as e:
            raise GitError(f"could not run git: {e}")
        if p.returncode != 0:
            raise GitError(p.stderr.decode("utf-8", "replace").strip() or "git failed")
        return p.stdout

    def commit(self, ref):
        """The full sha of a commit, or None when ref names no commit here."""
        if ref not in self._commits:
            try:
                out = self._git("rev-parse", "--verify", "--quiet", ref + "^{commit}")
                self._commits[ref] = out.decode().strip() or None
            except GitError:
                self._commits[ref] = None
        return self._commits[ref]

    def tree(self, commit):
        """{path: blob sha} for every file in a commit."""
        if commit not in self._trees:
            out = self._git("ls-tree", "-r", "-z", commit)
            files = {}
            for entry in out.split(b"\0"):
                if not entry:
                    continue
                meta, _, path = entry.partition(b"\t")
                parts = meta.split()
                if len(parts) == 3 and parts[1] == b"blob":
                    files[path.decode("utf-8", "surrogateescape")] = parts[2].decode()
            self._trees[commit] = files
            by_name = {}
            for p in files:
                by_name.setdefault(p.rsplit("/", 1)[-1], []).append(p)
            self._by_name[commit] = by_name
        return self._trees[commit]

    def resolve(self, commit, cited):
        """(path, None) for the one file at commit the citation names, or (None, reason)."""
        files = self.tree(commit)
        if cited in files:
            return cited, None
        # An absolute path (a reader's own checkout) matches the repo file it ends with;
        # a relative one never does, so an undeclared key like S/ is never guessed.
        absolute = cited.startswith(("/", "~")) or re.match(r"[A-Za-z]:[/\\]", cited) is not None
        if absolute:
            cited = cited.replace("\\", "/")
        name = cited.rsplit("/", 1)[-1]
        hits = sorted(p for p in self._by_name[commit].get(name, [])
                      if p == cited or p.endswith("/" + cited)
                      or (absolute and cited.endswith("/" + p)))
        if len(hits) == 1:
            return hits[0], None
        if hits:
            return None, f"{len(hits)} files end with this name at the pin; cite more of the path"
        return None, "not in the repo at the pin"

    def renames(self, pin, target):
        """{old path: new path} for files git sees as renamed between two commits."""
        key = (pin, target)
        if key not in self._renames:
            out = self._git("diff", "--name-status", "-z", "-M", "--no-color", pin, target)
            tokens = out.split(b"\0")
            found = {}
            i = 0
            while i < len(tokens):
                status = tokens[i].decode()
                if not status:
                    i += 1
                    continue
                if status[0] in "RC":
                    old, new = tokens[i + 1], tokens[i + 2]
                    if status[0] == "R":
                        found[old.decode("utf-8", "surrogateescape")] = new.decode("utf-8", "surrogateescape")
                    i += 3
                else:
                    i += 2
            self._renames[key] = found
        return self._renames[key]

    def hunks(self, blob_a, blob_b):
        key = (blob_a, blob_b)
        if key not in self._hunks:
            self._hunks[key] = parse_hunks(self._git("diff", *self.DIFF_OPTS, blob_a, blob_b))
        return self._hunks[key]

    def line_count(self, blob):
        if blob not in self._lines:
            data = self._git("cat-file", "blob", blob)
            n = data.count(b"\n")
            if data and not data.endswith(b"\n"):
                n += 1
            self._lines[blob] = n
        return self._lines[blob]


# ---- Checking one citation -------------------------------------------------------------

def _span(start, end):
    return str(start) if start == end else f"{start}-{end}"


def apply_alias(cited, aliases):
    """The cited path with the first matching --alias FROM replaced by its TO."""
    for frm, to in aliases:
        if cited.startswith(frm):
            return _clean_path(to + cited[len(frm):])
    return cited


def check(repo, cite, pin, target, aliases=(), workroom=None):
    """Fill in status, now and note for one citation dict."""
    row = dict(cite)
    row.update(path="", now="", note="")
    if pin is None:
        row.update(status="unresolved", note="no pin found: pass --pin, or add a Base: line or 'at <sha>'")
        return row
    path, why = repo.resolve(pin, apply_alias(cite["cited"], aliases))
    if path is None:
        if cite.get("key") and why == "not in the repo at the pin":
            row.update(status="outside", note=f"{cite['key']} is {cite['cited']}, not a file in this repo; not checked")
        elif workroom and why == "not in the repo at the pin" and os.path.isfile(os.path.join(workroom, cite["cited"])):
            row.update(status="outside", note="a workroom file, not code in this repo; not checked")
        else:
            row.update(status="unresolved", note=why)
        return row
    row["path"] = path
    pin_blob = repo.tree(pin)[path]
    length = repo.line_count(pin_blob)
    if cite["start"] > length:
        row.update(status="unresolved", note=f"the file had {length} lines at the pin")
        return row
    target_files = repo.tree(target)
    new_path = path
    if path not in target_files:
        new_path = repo.renames(pin, target).get(path)
        if new_path is None or new_path not in target_files:
            row.update(status="missing", note="the file is gone at the target")
            return row
        row["note"] = f"renamed from {path}"
    target_blob = target_files[new_path]
    start, end = cite["start"], cite["end"]
    if target_blob == pin_blob:
        touched, new_start, new_end = False, start, end
    else:
        hunks = repo.hunks(pin_blob, target_blob)
        if not hunks:
            row.update(status="changed", now=f"{new_path}:{_span(start, end)}",
                       note="the file changed but git gave no line diff")
            return row
        touched, new_start, new_end = map_range(start, end, hunks)
    where = f"{new_path}:{_span(new_start, new_end)}"
    if touched:
        row.update(status="changed", now="near " + where)
    elif new_path != path or new_start != start:
        row.update(status="moved", now=where)
    else:
        row.update(status="unchanged", now=where)
    return row


# ---- Inputs and output -----------------------------------------------------------------

def collect_files(args):
    files = []
    for a in args:
        if os.path.isdir(a):
            for root, dirs, names in os.walk(a):
                dirs[:] = sorted(d for d in dirs if not d.startswith("."))
                for n in sorted(names):
                    if n.lower().endswith((".md", ".markdown")):
                        files.append(os.path.join(root, n))
        elif os.path.isfile(a):
            files.append(a)
        else:
            raise FileNotFoundError(a)
    return files


def _first_commit(repo, shas):
    for sha in shas:
        full = repo.commit(sha)
        if full:
            return full
    return None


def _sorted_aliases(pairs):
    return sorted(pairs, key=lambda a: (-len(a[0]), a[0]))


def recheck(repo, files, pin_ref=None, target_ref="origin/main", aliases=(), keys=(), workroom=None):
    """(target sha, rows) for every citation in every file.

    aliases is a list of (FROM, TO) pairs; the longest FROM is tried first. keys is a list
    of (KEY, path) pairs from the command line; they win over keys a file declares.
    """
    cli_aliases = list(aliases)
    cli_keys = dict(keys)
    target = repo.commit(target_ref)
    if target is None:
        raise GitError(f"target '{target_ref}' is not a commit in {repo.path}; "
                       "run git fetch first or pass --target")
    forced = None
    if pin_ref:
        forced = repo.commit(pin_ref)
        if forced is None:
            raise GitError(f"pin '{pin_ref}' is not a commit in {repo.path}")
    rows = []
    for f in files:
        with open(f, encoding="utf-8", errors="replace") as fh:
            text = fh.read()
        file_pin = forced or _first_commit(repo, pin_candidates(text))
        shown = f.replace(os.sep, "/")
        file_rows = []
        file_keys, folder_keys = declared_keys(text)
        file_keys.update(cli_keys)
        cli_from = {frm for frm, _ in cli_aliases}
        file_aliases = _sorted_aliases(cli_aliases + [a for a in folder_keys if a[0] not in cli_from])
        for cite in find_citations(text) + find_key_citations(text, file_keys):
            if cite.get("key"):
                citation = f"{cite['key']}:{_span(cite['start'], cite['end'])}"
            else:
                citation = f"{cite['cited']}:{_span(cite['start'], cite['end'])}"
            newer = cite["newer"]
            newer_pin = None if forced or not newer else repo.commit(newer[2])
            if newer_pin:
                # A recheck note: check its newer range from its own sha.
                pin = newer_pin
                cite = dict(cite, start=newer[0], end=newer[1])
            else:
                pin = forced or _first_commit(repo, cite["line_pins"]) or file_pin
            row = check(repo, cite, pin, target, file_aliases, workroom)
            if newer_pin:
                said = f"checked from its recheck note, {_span(newer[0], newer[1])} at {newer[2]}"
                row["note"] = f"{said}; {row['note']}" if row["note"] else said
            row["source"] = f"{shown}:{cite['line_no']}"
            row["pin"] = pin[:10] if pin else ""
            row["citation"] = citation
            for k in ("col", "line_no", "line_pins", "newer", "key"):
                row.pop(k, None)
            file_rows.append(((cite["line_no"], cite["col"]), row))
        # Path and key citations interleave in reading order, file by file.
        rows.extend(row for _, row in sorted(file_rows, key=lambda pair: pair[0]))
    return target, rows


def _cell(text):
    return str(text).replace("|", "\\|").replace("\n", " ")


def _code(text):
    return f"`{text}`" if text else ""


def counts(rows):
    c = {s: 0 for s in STATUSES}
    for r in rows:
        c[r["status"]] += 1
    return c


def render_markdown(rows, target_ref, target, n_files):
    out = []
    if not rows:
        out.append(f"No code citations found in {n_files} file(s).")
        return "\n".join(out) + "\n"
    out.append("| Where cited | Citation | Pin | Status | Now | Note |")
    out.append("|---|---|---|---|---|---|")
    for r in rows:
        now = r["now"]
        if now.startswith("near "):
            now_cell = "near " + _code(now[5:])
        else:
            now_cell = _code(now)
        out.append("| " + " | ".join(_cell(x) for x in (
            r["source"], _code(r["citation"]), _code(r["pin"]), r["status"], now_cell, r["note"])) + " |")
    c = counts(rows)
    out.append("")
    out.append(f"{len(rows)} citation(s) checked against {target_ref} ({target[:10]}): "
               + ", ".join(f"{c[s]} {s}" for s in STATUSES) + ".")
    return "\n".join(out) + "\n"


def _alias_arg(text):
    frm, sep, to = text.partition("=")
    if not sep or not frm:
        raise argparse.ArgumentTypeError(f"--alias wants FROM=TO, as in S/=command-room/shared/scripts/; got {text!r}")
    return frm, to


def _key_arg(text):
    frm, sep, to = text.partition("=")
    if not sep or not to or not re.fullmatch(_KEY, frm):
        raise argparse.ArgumentTypeError(f"--key wants KEY=path with an upper-case KEY, as in H=src/helpers.py; got {text!r}")
    return frm, to


def main(argv=None):
    parser = argparse.ArgumentParser(
        prog="recheck_pins.py",
        description=__doc__.split("\nStandard library only.")[0],
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument("inputs", nargs="+", metavar="FILE_OR_FOLDER",
                        help="Markdown files, or folders searched for .md files")
    parser.add_argument("--repo", default=".", help="the git repo the citations point into (default: here)")
    parser.add_argument("--pin", help="the commit the citations were true at; overrides any pin in the files")
    parser.add_argument("--target", default="origin/main", help="the commit to check against (default: origin/main)")
    parser.add_argument("--alias", action="append", default=[], type=_alias_arg, metavar="FROM=TO",
                        help="read a cited path that starts with FROM as starting with TO; repeatable")
    parser.add_argument("--key", action="append", default=[], type=_key_arg, metavar="KEY=PATH",
                        help="read KEY:123 as line 123 of PATH; repeatable; wins over keys a file declares")
    parser.add_argument("--workroom", help="the private notes folder: a cited path found there is outside, not unresolved")
    parser.add_argument("--json", action="store_true", help="print JSON instead of a Markdown table")
    args = parser.parse_args(argv)

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    try:
        files = collect_files(args.inputs)
    except FileNotFoundError as e:
        print(f"recheck_pins: no such file or folder: {e}", file=sys.stderr)
        return 2
    if not files:
        print("recheck_pins: no Markdown files found in the inputs", file=sys.stderr)
        return 2
    try:
        repo = Repo(os.path.expanduser(args.repo))
        workroom = os.path.expanduser(args.workroom) if args.workroom else None
        target, rows = recheck(repo, files, args.pin, args.target, args.alias, args.key, workroom)
    except GitError as e:
        print(f"recheck_pins: {e}", file=sys.stderr)
        return 2

    if args.json:
        print(json.dumps({"target": args.target, "target_sha": target, "files": len(files),
                          "counts": counts(rows), "rows": rows}, indent=1))
    else:
        sys.stdout.write(render_markdown(rows, args.target, target, len(files)))
    return 0 if all(r["status"] in PASSING for r in rows) else 1


if __name__ == "__main__":
    sys.exit(main())
