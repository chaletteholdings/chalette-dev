// Score a run: one verdict per step and one per issue.
//   node score.mjs <steps.json> <results.json>   -> writes <results>_scored.json
// Prints verdicts and reasons only, never answer text (the run may be on a real folder).
import fs from "node:fs";
import { loadSettings, scoreRuns, rollUp } from "./lib.mjs";

const S = loadSettings();
const [sf, rf] = process.argv.slice(2);
if (!sf || !rf) { console.log("usage: node score.mjs <steps.json> <results.json>"); process.exit(2); }
const steps = JSON.parse(fs.readFileSync(sf, "utf8"));
const rows = JSON.parse(fs.readFileSync(rf, "utf8"));
// The newest row for each step and run.
const byRun = new Map(); rows.forEach(r => byRun.set(r.id + "#" + (r.run || 1), r));
const rowsOf = id => [...byRun.values()].filter(r => r.id === id);
const last = new Map(); rows.forEach(r => { if ((r.run || 1) === 1) last.set(r.id, r); });
const scored = steps.map(s => ({ id: s.id, issue: s.issue, ...scoreRuns(s, rowsOf(s.id), S) }));
const issues = rollUp(steps, scored);
// The version step proves the chat ran on the release the settings name. Without it nothing closes.
const probes = steps.filter(s => s.version_probe);
const version_confirmed = probes.length > 0 && probes.every(s => { const r = last.get(s.id); return r && r.status === "ok" && (r.answer || "").includes(S.release); });
console.log(`version step: ${probes.length ? (version_confirmed ? "the chat named " + S.release : "the chat did NOT name " + S.release) : "none in this set"}`);
for (const o of scored) console.log(`step ${o.id} #${[].concat(o.issue || []).join(",")} ${o.verdict} (${o.passed} of ${o.of}) | ${o.answered_by}${o.why.length ? " :: " + o.why.join("; ") : ""}`);
console.log("");
for (const o of issues) console.log(`issue #${o.issue} ${o.verdict}${o.why.length ? " :: " + o.why.join(" / ") : ""}`);
const out = rf.replace(/\.json$/, "") + "_scored.json";
fs.writeFileSync(out, JSON.stringify({ scored_at: new Date().toISOString(), release: S.release, release_sha: S.release_sha, expect_plugin: S.expect_plugin, version_confirmed, steps: scored, issues }, null, 1));
console.log("\nwrote " + out);
