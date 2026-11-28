// Close clear passes on cr1 and write the list a person must look at.
//   node close.mjs <results_scored.json>            dry run: says what it would do
//   node close.mjs <results_scored.json> --apply    posts, removes "needs UAT", closes
// An issue closes only when ALL of these hold, else it goes to the review list:
//   1. its verdict is CLEAR PASS (lib.mjs rollUp)
//   2. the run's version step named the release in the settings
//   3. the issue is open on cr1 and carries no label that means a person decides (HOLD_LABELS)
//   4. every merged pull request that references the issue is inside the release commit
//   5. the comment text scans clean with cr1-scrub
//   6. the person running it is Matthew (owner ruling 2026-11-27: clear passes close on their own)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { loadSettings, PLUGIN_ROOT } from "./lib.mjs";

const S = loadSettings();
const [scoredFile, flag] = process.argv.slice(2);
if (!scoredFile) { console.log("usage: node close.mjs <results_scored.json> [--apply]"); process.exit(2); }
const APPLY = flag === "--apply";
const R = S.cr1_repo;
const run = JSON.parse(fs.readFileSync(scoredFile, "utf8"));
const HOLD_LABELS = S.hold_labels || ["programme", "needs-owner", "needs-erick", "blocked", "uat-blocked", "needs evidence", "question"];
const gh = (...a) => execFileSync("gh", a, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const ghJson = (...a) => JSON.parse(gh("api", ...a) || "null");

function whoIsRunning() {
  try { const o = JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, "config", "operator.local.json"), "utf8")); if (o.operator) return o.operator; } catch {}
  try { if (gh("api", "user", "--jq", ".login") === "chaletteholdings") return "m"; } catch {}
  return "team";
}

// Merged pull requests on cr1 that reference the issue, and whether each is inside the release.
function fixInsideRelease(n) {
  const lines = gh("api", `repos/${R}/issues/${n}/timeline`, "--paginate", "--jq",
    `.[] | select(.event=="cross-referenced") | .source.issue | select(.pull_request != null and .repository.full_name=="${R}") | .number`);
  const prs = [...new Set(lines.split("\n").filter(Boolean).map(Number))];
  const merged = [];
  for (const p of prs) {
    const pr = ghJson(`repos/${R}/pulls/${p}`);
    if (pr.merged && pr.base.ref === "main") merged.push({ pr: p, sha: pr.merge_commit_sha });
  }
  if (!merged.length) return { ok: false, why: "no merged pull request references the issue, so the fix cannot be placed in the release", merged };
  for (const m of merged) {
    const st = ghJson(`repos/${R}/compare/${S.release_sha}...${m.sha}`).status;
    m.inside = st === "behind" || st === "identical";
    if (!m.inside) return { ok: false, why: `pull request #${m.pr} is not inside release ${S.release} (compare says ${st})`, merged };
  }
  return { ok: true, merged };
}

function scrubClean(text) {
  if (!S.scrub_terms || !fs.existsSync(S.scrub_terms)) return { ok: false, why: "no scrub terms file in the settings (scrub_terms)" };
  const scan = path.join(PLUGIN_ROOT, "skills", "cr1-scrub", "scripts", "scrub_scan.py");
  for (const py of ["python", "python3"]) {
    try { execFileSync(py, [scan, "scan", "--terms", S.scrub_terms, "-"], { input: text, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }); return { ok: true }; }
    catch (e) { if (e.status === 1) return { ok: false, why: "scrub found: " + String(e.stdout).trim().split("\n").slice(0, 3).join(" / ") }; }
  }
  return { ok: false, why: "could not run the scrub (no Python)" };
}

function comment(issue, fix) {
  const steps = issue.steps.map(s => s.id).join(", ");
  const day = (run.scored_at || "").slice(0, 10);
  return [
    `Closed by the chat test (chalette-dev cr1-chat-test), run on Command Room Internal on ${day}.`,
    ``,
    `Changed: nothing in code. This records the acceptance test.`,
    `Verified: in a claude.ai chat on release ${S.release} (cr1 ${S.release_sha.slice(0, 8)}), the chat named that release, and ${issue.steps.length} step(s) (${steps}) passed every automatic check, each answered by a skill from the ${S.expect_plugin} plugin. The fix (${fix.merged.map(m => "#" + m.pr).join(", ")}) is inside that release. The test set marks these steps as the issue's whole acceptance check.`,
    `Still needed: nothing. Reopen if the problem comes back in use.`,
  ].join("\n");
}

const who = whoIsRunning();
const closed = [], review = [];
for (const issue of run.issues) {
  const hold = why => review.push({ ...issue, hold: why });
  if (issue.verdict !== "CLEAR PASS") { hold(issue.verdict); continue; }
  if (!run.version_confirmed) { hold(`passed, but the run did not prove it was on release ${S.release}`); continue; }
  const st = ghJson(`repos/${R}/issues/${issue.issue}`);
  if (st.state !== "open") { hold(`passed; already ${st.state} on cr1`); continue; }
  // Labels that mean a person decides. `programme` is "a person's test; never auto-closed".
  const stop = (st.labels || []).map(l => l.name).filter(n => HOLD_LABELS.includes(n));
  if (stop.length) { hold(`passed; labelled ${stop.join(", ")}, so a person closes it`); continue; }
  let fix; try { fix = fixInsideRelease(issue.issue); } catch (e) { hold("passed; could not read the fix from GitHub: " + String(e.message).slice(0, 120)); continue; }
  if (!fix.ok) { hold("passed; " + fix.why); continue; }
  const body = comment(issue, fix);
  const sc = scrubClean(body);
  if (!sc.ok) { hold("passed; closing comment not posted: " + sc.why); continue; }
  if (who !== "m") { hold("passed and ready to close; Matthew closes when someone else runs the test"); continue; }
  if (!APPLY) { closed.push({ issue: issue.issue, would: true }); console.log(`would close #${issue.issue}`); continue; }
  const tmp = path.join(os.tmpdir(), `cr1-chat-test-${issue.issue}.md`);
  fs.writeFileSync(tmp, body);
  gh("issue", "comment", String(issue.issue), "-R", R, "--body-file", tmp);
  if ((st.labels || []).some(l => l.name === "needs UAT")) gh("issue", "edit", String(issue.issue), "-R", R, "--remove-label", "needs UAT");
  gh("issue", "close", String(issue.issue), "-R", R, "--reason", "completed");
  fs.rmSync(tmp);
  const after = ghJson(`repos/${R}/issues/${issue.issue}`).state;
  closed.push({ issue: issue.issue, state_after: after });
  console.log(`closed #${issue.issue} (GitHub now says ${after})`);
}

// The review list: one line per issue, what to look at and where.
const order = { FAIL: 0, "NOT RUN": 1, "NEEDS EYES": 2 };
review.sort((a, b) => (order[a.verdict] ?? 3) - (order[b.verdict] ?? 3) || a.issue - b.issue);
const md = [`# Chat test review, ${(run.scored_at || "").slice(0, 16).replace("T", " ")} UTC`, ``,
  `Release ${S.release}. ${closed.length} ${APPLY ? "closed" : "would close"}: ${closed.map(c => "#" + c.issue).join(", ") || "none"}. ${review.length} need a person.`, ``,
  `| Issue | Result | What to look at | Chat |`, `|---|---|---|---|`,
  ...review.map(r => `| #${r.issue} | ${r.verdict} | ${[r.hold !== r.verdict ? r.hold : "", ...r.why].filter(Boolean).join("; ").replace(/\|/g, "/")} | ${r.steps.map(s => s.url ? `[${s.id}](${s.url})` : s.id).join(" ")} |`)].join("\n");
const reviewFile = scoredFile.replace(/_scored\.json$/, "").replace(/\.json$/, "") + "_review.md";
fs.writeFileSync(reviewFile, md + "\n");
fs.writeFileSync(scoredFile, JSON.stringify({ ...run, closed, review, closed_by: who, applied: APPLY }, null, 1));
console.log(`\n${closed.length} ${APPLY ? "closed" : "would close"}, ${review.length} for review. Review list: ${reviewFile}`);
