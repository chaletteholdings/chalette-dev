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
        m = re.search(rf"{size}:\s*{{ maps: (\d+),\s*lenses: (\d+), skeptics: (\d+) }}", s)
        row = re.search(rf"^\| {size} \| (\d+) \| (\d+) \| (\d+) \|", doc, flags=re.M)
        assert m and row and m.groups() == row.groups(), size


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
