// Check everything a run needs, before any chat starts.
//   node preflight.mjs [steps.json]
// Prints one line per check and exits 1 if any fails.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { loadSettings, validateSteps } from "./lib.mjs";

let bad = 0;
// The note says what to do, so it shows only on a failed line.
const line = (ok, what, note = "") => { console.log(`${ok ? "ok  " : "FAIL"} ${what}${!ok && note ? ": " + note : ""}`); if (!ok) bad++; };

const major = Number(process.versions.node.split(".")[0]);
line(major >= 22, "Node 22 or later", process.versions.node);
let S = null;
try { S = loadSettings(); line(true, "settings file"); } catch (e) { line(false, "settings file", e.message); }
if (S) {
  // The chat's device can be another computer (a Mac reached through + then Devices); then the
  // folder is not on this one and the run cannot check it from here.
  if (fs.existsSync(S.allow_folder)) line(true, "the allowed folder exists on this computer");
  else console.log(`note the allowed folder is not on this computer: fine only if it is on the chat's device (${S.device || "no device set"})`);
  try { fs.mkdirSync(S.results_dir, { recursive: true }); line(true, "results folder"); } catch (e) { line(false, "results folder", e.message); }
  line(!!S.scrub_terms && fs.existsSync(S.scrub_terms), "scrub terms file (needed to post closing comments)", S.scrub_terms ? "" : "not set");
  let pages = null;
  try { pages = (await (await fetch(`http://127.0.0.1:${S.port}/json`)).json()).filter(t => t.type === "page"); line(true, `Chrome on DevTools port ${S.port}`); }
  catch { line(false, `Chrome on DevTools port ${S.port}`, "start Chrome with --remote-debugging-port and its own profile"); }
  if (pages) {
    const cl = pages.find(p => p.url.includes("claude.ai"));
    line(!!cl, "a claude.ai tab is open", cl ? "" : "open https://claude.ai in that Chrome");
    if (cl) line(!/\/login|\/signup/.test(new URL(cl.url).pathname), "signed in to claude.ai", "sign in by hand in that Chrome");
  }
  try { execFileSync("gh", ["api", `repos/${S.cr1_repo}`, "--jq", ".full_name"], { stdio: ["ignore", "pipe", "pipe"] }); line(true, "GitHub can read " + S.cr1_repo); }
  catch { line(false, "GitHub can read " + S.cr1_repo, "run gh auth login"); }
}
const [stepsFile] = process.argv.slice(2);
if (stepsFile) {
  try { const p = validateSteps(JSON.parse(fs.readFileSync(stepsFile, "utf8"))); line(!p.length, "test set", p.join("; ")); }
  catch (e) { line(false, "test set", e.message); }
}
process.exit(bad ? 1 : 0);
