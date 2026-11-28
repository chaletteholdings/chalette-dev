// Check everything a run needs, before any chat starts.
//   node preflight.mjs [steps.json]
// Prints one line per check and exits 1 if any fails.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { loadSettings, validateSteps, connect, accountLabel, deviceState, settle, sleep } from "./lib.mjs";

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
    const signedIn = cl && !/\/login|\/signup/.test(new URL(cl.url).pathname);
    if (cl) line(signedIn, "signed in to claude.ai", "sign in by hand in that Chrome");
    // The seat (owner ruling 2026-11-27): the right account, and its computer connected. Skipped
    // with --no-seat, because this check opens a new chat page in the test tab.
    if (signedIn && !process.argv.includes("--no-seat")) {
      const c = await connect(S.port);
      await c.send("Page.navigate", { url: "https://claude.ai/new" }); await sleep(2500); await settle(c);
      const used = await c.ev("(()=>{const m=document.body.innerText.match(/used (\d+)% of your weekly limit/i);return m?Number(m[1]):-1})()");
      line(used < Number(S.stop_at_usage_percent || 97), `weekly usage is under the stop line (${used < 0 ? "no banner" : used + "%"})`, `at ${used}%, and the run stops at ${S.stop_at_usage_percent || 95}%`);
      const acct = await accountLabel(c);
      line(!S.account_label || acct.includes(S.account_label), `the account is the one in the settings (${acct || "unreadable"})`, `expected a label containing "${S.account_label}"`);
      if (S.device) { const d = await deviceState(c, S.device, false); line(d === "CONNECTED", `the computer "${S.device}" is connected to that account`, d); }
      else console.log("note no computer is named in the settings (device), so chats will not be linked to one");
      c.close();
    }
  }
  try { execFileSync("gh", ["api", `repos/${S.cr1_repo}`, "--jq", ".full_name"], { stdio: ["ignore", "pipe", "pipe"] }); line(true, "GitHub can read " + S.cr1_repo); }
  catch { line(false, "GitHub can read " + S.cr1_repo, "run gh auth login"); }
}
const [stepsFile] = process.argv.slice(2).filter(a => !a.startsWith("--"));
if (stepsFile) {
  try { const p = validateSteps(JSON.parse(fs.readFileSync(stepsFile, "utf8")), S || {}); line(!p.length, "test set", p.join("; ")); }
  catch (e) { line(false, "test set", e.message); }
}
process.exit(bad ? 1 : 0);
