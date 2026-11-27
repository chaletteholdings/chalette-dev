"""cr1-review's Workflow script parses as JavaScript, and its meta and sizes stay in shape.

The script lives in a Markdown file and is pasted into the Workflow tool as is, so a stray
backtick inside one of its template strings breaks every review without any other test
noticing. This extracts it and asks node, or macOS's own JavaScriptCore, to parse it.
Skipped where neither is installed.
"""
import pathlib
import re
import shutil
import subprocess

import pytest

DOC = (pathlib.Path(__file__).resolve().parent.parent / "chalette-dev" / "skills" / "cr1-review"
       / "references" / "review_workflow.md")


def _script():
    blocks = re.findall(r"```js\n(.*?)```", DOC.read_text(encoding="utf-8"), flags=re.S)
    assert len(blocks) == 1, "review_workflow.md must hold exactly one js block, the script"
    return blocks[0]


def test_script_starts_with_a_literal_meta():
    s = _script()
    assert s.startswith("export const meta = {")
    meta = s.split("\n}\n", 1)[0]
    assert "${" not in meta and "`" not in meta, "meta must be a pure literal"
    titles = re.findall(r"title: '([^']+)'", meta)
    called = re.findall(r"phase\('([^']+)'\)", s)
    assert set(called) <= set(titles), f"phase() titles not in meta: {set(called) - set(titles)}"


def test_script_uses_no_clock_or_randomness():
    s = _script()
    assert not re.search(r"Date\.now\(|Math\.random\(|new Date\(\s*\)", s), "these throw in a workflow"


def test_sizes_match_the_documented_table():
    s = _script()
    doc = DOC.read_text(encoding="utf-8")
    for size in ("quick", "standard", "full"):
        m = re.search(rf"{size}:\s*{{ maps: (\d+),\s*lenses: (\d+), skeptics: (\d+),\s*per_skeptic: (\d+), per_lens: (\d+) }}", s)
        row = re.search(rf"^\| {size} \| (\d+) \| (\d+) \| (\d+) \| (\d+) \| (\d+|no cap) \|", doc, flags=re.M)
        assert m and row, size
        assert m.groups()[:4] == row.groups()[:4], size
        assert (m.group(5) == "0") == (row.group(5) == "no cap") and (m.group(5) == "0" or m.group(5) == row.group(5)), size


JSC = pathlib.Path("/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc")


def _parser():
    if shutil.which("node"):
        return lambda f: ["node", "--check", str(f)]
    if JSC.exists():
        return lambda f: [str(JSC), "-e", f"checkSyntax({str(f)!r})"]
    return None


@pytest.mark.skipif(_parser() is None, reason="neither node nor JavaScriptCore is installed")
def test_script_parses_as_javascript(tmp_path):
    body = _script().replace("export const meta", "const meta", 1)
    wrapped = tmp_path / "script.js"
    # The Workflow tool runs the body inside an async function, with these hooks in scope.
    wrapped.write_text("async function agent(){}\nasync function parallel(){}\nfunction log(){}\n"
                       "function phase(){}\nconst args = {};\n(async () => {\n" + body + "\n})();\n",
                       encoding="utf-8")
    result = subprocess.run(_parser()(wrapped), capture_output=True, text=True)
    assert result.returncode == 0, result.stderr + result.stdout


HARNESS = r"""
const out = (typeof print === 'function') ? print : (s => console.log(s));
const calls = [];
function phase() {}
function log() {}
async function parallel(thunks) { const r = []; for (const t of thunks) { try { r.push(await t()) } catch (e) { r.push(null) } } return r }
async function agent(prompt, opts) {
  const label = opts.label;
  calls.push(label);
  if (label === 'context') return { head_matches: true, head_seen: 'abc1234', rulings_in_force: [], same_day: [], in_flight: [], doc_bases: [], predates: [], not_read: [] };
  if (label === 'scope') return { maps: [] };
  if (label.startsWith('map:')) return { map_path: 'm.md', read_at: 'abc1234', summary: '', key_facts: [], surprises: [], not_read: [] };
  if (label.startsWith('lens:')) {
    const f = (sev, i) => ({ title: label + ' ' + sev + ' ' + i, severity: sev, claim: 'c', evidence: ['a.py:1'], recommendation: 'r', affects: [], tags: ['#safety'], owner_question: false });
    const fs = [];
    for (let i = 0; i < 6; i++) fs.push(f('consider', i));
    for (let i = 0; i < 6; i++) fs.push(f('must', i));
    return { read_at: 'abc1234', findings: fs, strengths: [], not_read: [] };
  }
  if (label.startsWith('skeptic:')) {
    if (__DROP_SKEPTIC__ && calls.filter(c => c.startsWith('skeptic:')).length === 1) return null;
    const ids = [...prompt.matchAll(/FINDING (\S+) \(/g)].map(m => m[1]);
    return { verdicts: ids.map(id => ({ id, read_at: 'abc1234', holds: !id.endsWith('-2'), confidence: 'high', corrected_claim: '', settled_by: '', reach: 'n/a', evidence: [], note: '' })) };
  }
  if (label === 'critic') return { read_at: 'abc1234', findings: [], conflicts: [], unread_sources: [] };
  if (label === 'scribe') return { file: 'x', read_this_first: [], owner_questions: [], counts: { must: 0, should: 0, critic: 0, not_verified: 0, refuted: 0 } };
  throw new Error('unexpected agent ' + label);
}
const args = __ARGS__;
(async () => {
  const result = await (async () => {
__BODY__
  })();
  out(JSON.stringify({ result, calls }));
})().catch(e => out(JSON.stringify({ error: String(e) })));
"""


def _run_script(tmp_path, size, drop_skeptic=False):
    if shutil.which("node") is None and not JSC.exists():
        pytest.skip("neither node nor JavaScriptCore is installed")
    import json
    args = {"size": size, "tag": "t", "date": "2026-01-01", "question": "q", "docs": ["d.md"], "repo": "r",
            "commit": "abc1234", "base": "sample main v1", "workroom": "w", "rulings": "none: sample",
            "handover": "none: sample", "out": "o", "usage_reading": "sample",
            "lenses": [{"key": k, "ask": "a"} for k in ("rulings", "reach", "safety", "feasibility", "product")],
            "maps": [{"key": f"0{i}_m", "scope": "s"} for i in range(4)], "owner_said_go": size == "full"}
    body = _script().split("\n}\n", 1)[1]  # everything after meta
    src = (HARNESS.replace("__ARGS__", json.dumps(args)).replace("__BODY__", body)
           .replace("__DROP_SKEPTIC__", "true" if drop_skeptic else "false"))
    f = tmp_path / "run.js"
    f.write_text(src, encoding="utf-8")
    cmd = ["node", str(f)] if shutil.which("node") else [str(JSC), str(f)]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    assert res.returncode == 0, res.stderr + res.stdout
    data = json.loads(res.stdout.strip().splitlines()[-1])
    assert "error" not in data, data
    return data["result"], data["calls"]


def test_quick_run_keeps_eight_agents_and_checks_eight_findings(tmp_path):
    result, calls = _run_script(tmp_path, "quick")
    assert result["stopped"] is False
    assert len(calls) == 8, calls  # context, 3 lenses, 2 skeptics, critic, scribe
    assert sum(c.startswith("skeptic:") for c in calls) == 2
    counts = result["counts"]
    assert counts["findings"] == 15, "3 lenses, 5 each, musts kept before considers"
    assert counts["consider"] == 0
    assert counts["checked"] == 8 and counts["not_verified"] == 7
    assert counts["held"] + counts["refuted"] == 8 and counts["refuted"] > 0


def test_standard_run_has_one_skeptic_per_finding(tmp_path):
    result, calls = _run_script(tmp_path, "standard")
    assert sum(c.startswith("map:") for c in calls) == 4
    skeptics = [c for c in calls if c.startswith("skeptic:")]
    assert len(skeptics) == 13 and all("," not in c for c in skeptics)
    assert result["counts"]["findings"] == 60 and result["counts"]["checked"] == 13


def test_an_empty_skeptic_leaves_its_findings_not_verified(tmp_path):
    result, _ = _run_script(tmp_path, "quick", drop_skeptic=True)
    assert result["stopped"] is False, "one of two empty is not more than half"
    assert result["counts"]["checked"] == 4 and result["counts"]["not_verified"] == 11
    assert any("Verify: 1 of 2" in f for f in result["failures"])
