"""The scrub reads a Command Room 1 book (one _hq/data/entities.json) and the older split parts alike (v0.8.0).

Before v0.8.0 the terms step read only _hq/data/entities/*.jsonl.txt, so on a cr1 book it found no
names at all and every scan passed on the fixed checks alone. Sample names only in this file."""
import json
import os
import pathlib
import subprocess
import sys

SCRIPT = (pathlib.Path(__file__).resolve().parent.parent / "chalette-dev" / "skills" / "cr1-scrub"
          / "scripts" / "scrub_scan.py")

PEOPLE = [{"id": "p1", "canonical_name": "Avery Samplewright", "emails": ["avery@samplefirm.example"]}]
ORGS = [{"id": "o1", "canonical_name": "Northwind Fixtures", "domains": ["northwindfix.example"], "scope": "client"},
        {"id": "o2", "canonical_name": "Command Room", "scope": "self"}]
THREADS = [{"id": "t1", "canonical_name": "Northwind Fixtures - Rollout", "folder_name": "Northwind Rollout",
            "kind": "client"}]


def _terms(book):
    out = subprocess.run([sys.executable, str(SCRIPT), "terms", "--book", str(book)],
                         capture_output=True, text=True, encoding="utf-8", check=True).stdout
    return [t for t in out.splitlines() if t.strip()]


def _split_book(root):
    d = root / "_hq" / "data" / "entities"
    d.mkdir(parents=True)
    for name, rows in (("people", PEOPLE), ("orgs", ORGS), ("threads", THREADS)):
        (d / f"{name}.part1.jsonl.txt").write_text("\n".join(json.dumps(r) for r in rows) + "\n", encoding="utf-8")
    return root


def _cr1_book(root):
    d = root / "_hq" / "data"
    d.mkdir(parents=True)
    (d / "entities.json").write_text(json.dumps({"version": 1, "people": PEOPLE, "orgs": ORGS,
                                                  "threads": THREADS, "engagements": []}), encoding="utf-8")
    return root


def test_cr1_book_yields_names(tmp_path):
    terms = _terms(_cr1_book(tmp_path / "cr1"))
    assert "Avery Samplewright" in terms and "Northwind Fixtures" in terms and "northwindfix.example" in terms
    assert not any(t.lower().startswith("command room") for t in terms), "the product name is never a term"


def test_cr1_book_and_split_book_give_the_same_terms(tmp_path):
    assert _terms(_cr1_book(tmp_path / "a")) == _terms(_split_book(tmp_path / "b"))


def _nested_book(root):
    """A current Command Room 1 book keeps people, orgs and threads under an "entities" block (cr1#455)."""
    d = root / "_hq" / "data"
    d.mkdir(parents=True)
    (d / "entities.json").write_text(json.dumps({"version": 1, "entities": {"people": PEOPLE, "orgs": ORGS,
                                                                           "threads": THREADS},
                                                  "workspace": {}}), encoding="utf-8")
    return root


def _run_terms(book, env=None):
    return subprocess.run([sys.executable, str(SCRIPT), "terms", "--book", str(book)],
                          capture_output=True, text=True, encoding="utf-8", env=env)


def test_nested_book_gives_the_same_terms_as_a_flat_book(tmp_path):
    terms = _terms(_nested_book(tmp_path / "nested"))
    assert "Avery Samplewright" in terms and "Northwind Fixtures" in terms and "northwindfix.example" in terms
    assert terms == _terms(_cr1_book(tmp_path / "flat"))


REFUSAL = "The name check did not run: no names could be read from this workspace."


def _assert_refused(r):
    assert r.returncode != 0, "a list with no book names must never pass as clean"
    assert r.stdout.strip() == "", "nothing a caller could mistake for a name list"
    assert REFUSAL in r.stderr


def test_missing_folder_refuses(tmp_path):
    _assert_refused(_run_terms(tmp_path / "no-such-book"))


def test_book_with_no_people_or_orgs_refuses(tmp_path):
    d = tmp_path / "empty" / "_hq" / "data"
    d.mkdir(parents=True)
    (d / "entities.json").write_text(json.dumps({"version": 1, "people": [], "orgs": [], "threads": []}),
                                     encoding="utf-8")
    _assert_refused(_run_terms(tmp_path / "empty"))


def test_family_list_alone_refuses(tmp_path):
    """A book with no names, with a sample family list loaded, still refuses.

    The script is copied out of the plugin so the plugin's own private config can
    never stand in for the sample list; the first run proves the sample list loaded."""
    copy = tmp_path / "plugin" / "skills" / "cr1-scrub" / "scripts" / "scrub_scan.py"
    copy.parent.mkdir(parents=True)
    copy.write_bytes(SCRIPT.read_bytes())
    local = tmp_path / "scrub.local.json"
    local.write_text(json.dumps({"family": ["Quillfernby"]}), encoding="utf-8")
    env = dict(os.environ, CR1_SCRUB_LOCAL=str(local))
    run = lambda book: subprocess.run([sys.executable, str(copy), "terms", "--book", str(book)],
                                      capture_output=True, text=True, encoding="utf-8", env=env)
    loaded = run(_nested_book(tmp_path / "named"))
    assert loaded.returncode == 0 and "Quillfernby" in loaded.stdout.splitlines(), "the sample family list loaded"
    d = tmp_path / "empty" / "_hq" / "data"
    d.mkdir(parents=True)
    (d / "entities.json").write_text(json.dumps({"version": 1, "entities": {"people": [], "orgs": [], "threads": []}}),
                                     encoding="utf-8")
    _assert_refused(run(tmp_path / "empty"))


def test_scan_catches_a_name_and_an_amount(tmp_path):
    terms = tmp_path / "terms.txt"
    terms.write_text("\n".join(_terms(_cr1_book(tmp_path / "book"))), encoding="utf-8")
    post = tmp_path / "post.md"
    post.write_text("Avery Samplewright sent an invoice for $1,234.56 (a sample amount).\n", encoding="utf-8")
    r = subprocess.run([sys.executable, str(SCRIPT), "scan", "--terms", str(terms), str(post)],
                       capture_output=True, text=True, encoding="utf-8")
    assert r.returncode == 1
    kinds = {line.split("\t")[0] for line in r.stdout.splitlines()}
    assert {"NAME", "MONEY"} <= kinds



# --- cr1#2473: sources and one fingerprint rule with cr1's scan.py --------------------

def _isolated(tmp_path):
    """The script copied out of the plugin, so this computer's private config never loads (no env var)."""
    copy = tmp_path / "plugin" / "skills" / "cr1-scrub" / "scripts" / "scrub_scan.py"
    copy.parent.mkdir(parents=True)
    copy.write_bytes(SCRIPT.read_bytes())
    env = {k: v for k, v in os.environ.items() if k != "CR1_SCRUB_LOCAL"}
    return lambda *args: subprocess.run([sys.executable, str(copy), *args], capture_output=True, text=True,
                                        encoding="utf-8", env=env)


def _module():
    import importlib.util
    spec = importlib.util.spec_from_file_location("scrub_scan_fp", SCRIPT)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _many_book(root, n=25):
    d = root / "_hq" / "data"
    d.mkdir(parents=True)
    people = [{"id": f"p{i}", "canonical_name": f"Zorvane{i:02d} Quillbeck"} for i in range(n)]
    (d / "entities.json").write_text(json.dumps({"version": 1, "entities": {"people": people, "orgs": [], "threads": []}}),
                                     encoding="utf-8")
    return root


def test_2473_fingerprint_is_cr1_scan_rule():
    """The same list gives cr1 scan.py's fingerprint (review B4, SHOULD 1). The expected value was computed
    with cr1's scripts/scrub/scan.py (`fingerprint({norm(t) ...})`) on this exact sample list."""
    sample = [f"Zorvane{i:02d} Quillbeck's" for i in range(22)] + ["Brimtal O'Pal", "sample.example", "x@sample.example"]
    mod = _module()
    assert mod.fingerprint(sample) == "32cac424b154"
    assert mod.fingerprint(list(reversed(sample))) == "32cac424b154", "order never matters"
    assert mod.fingerprint(sample[:19]) == "-", "a short list carries a count only"
    # removal proof: the old rule (lower() and its own prefix) gives another value for the same list
    import hashlib
    old = hashlib.sha256(("cr1-scrub-sources-v1\n" + "\n".join(sorted({x.strip().lower() for x in sample})))
                         .encode("utf-8")).hexdigest()[:12]
    assert old != "32cac424b154"


def test_2473_sources_whole_list_matches_terms_and_prints_no_term(tmp_path):
    run = _isolated(tmp_path)
    book = _many_book(tmp_path / "book")
    terms = [t for t in run("terms", "--book", str(book)).stdout.splitlines() if t.strip()]
    out = run("sources", "--book", str(book))
    assert out.returncode == 0, out.stderr
    whole = next(line.split("\t") for line in out.stdout.splitlines() if line.startswith("WHOLE LIST"))
    assert whole[1] == str(len(terms)) and whole[2] == _module().fingerprint(terms)
    assert "Zorvane" not in out.stdout and "Quillbeck" not in out.stdout, "sources never prints a term"
    assert "lists from\t\t\tnone" in out.stdout


def test_2473_the_workspace_shared_lists_replace_this_computers(tmp_path):
    run = _isolated(tmp_path)
    book = _cr1_book(tmp_path / "book")
    before = set(run("terms", "--book", str(book)).stdout.splitlines())
    cfg = book / "_hq" / "config"
    cfg.mkdir(parents=True)
    (cfg / "scrub_lists.json").write_text(json.dumps({"family": ["Vantrellow"], "ignore_names": ["samplewright"]}),
                                          encoding="utf-8")
    after = set(run("terms", "--book", str(book)).stdout.splitlines())
    assert "Vantrellow" in after and "Vantrellow" not in before, "the shared family list is used"
    assert "Samplewright" in before and "Samplewright" not in after, "the shared ignore_names apply"
    assert "the workspace's _hq/config/scrub_lists.json" in run("sources", "--book", str(book)).stdout
    (cfg / "scrub_lists.json").write_text("{not json", encoding="utf-8")
    broken = run("terms", "--book", str(book))
    assert broken.returncode == 2 and broken.stdout == "", "an unreadable shared file stops, never falls back"


def test_2473_shared_ignore_words_apply(tmp_path):
    run = _isolated(tmp_path)
    book = _cr1_book(tmp_path / "book")
    before = set(run("terms", "--book", str(book)).stdout.splitlines())
    assert "Rollout" in before, "the fixture yields the word this test drops"
    cfg = book / "_hq" / "config"
    cfg.mkdir(parents=True)
    (cfg / "scrub_lists.json").write_text(json.dumps({"ignore_words": ["Rollout"]}), encoding="utf-8")
    after = set(run("terms", "--book", str(book)).stdout.splitlines())
    assert "Rollout" not in after, "the shared ignore_words apply"
    assert "Northwind Rollout" in after, "only that exact word is dropped"


def test_2473_a_shared_list_written_as_a_string_stops(tmp_path):
    run = _isolated(tmp_path)
    book = _cr1_book(tmp_path / "book")
    cfg = book / "_hq" / "config"
    cfg.mkdir(parents=True)
    for bad in ({"family": "Vantrellow"}, {"ignore_names": "samplewright"}, {"ignore_words": "northwind"},
                {"family": ["Vantrellow", 7]}):
        (cfg / "scrub_lists.json").write_text(json.dumps(bad), encoding="utf-8")
        for mode in ("terms", "sources"):
            out = run(mode, "--book", str(book))
            assert out.returncode == 2 and out.stdout == "", f"{mode} refuses {sorted(bad)} written badly"
            assert "is not a list of words" in out.stderr
