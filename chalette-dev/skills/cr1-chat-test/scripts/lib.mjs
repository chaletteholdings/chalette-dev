// Shared pieces for the chat-test scripts: settings, the DevTools connection, and the pure
// functions the self-test checks without a browser. Node 22 or later (global WebSocket).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PLUGIN_ROOT = path.resolve(HERE, "..", "..", "..");
export const LOCAL_SETTINGS = path.join(PLUGIN_ROOT, "config", "chat-test.local.json");

export const sleep = ms => new Promise(r => setTimeout(r, ms));

// Settings: CR1_CHAT_TEST_SETTINGS (a path) wins, then config/chat-test.local.json.
export function loadSettings() {
  const p = process.env.CR1_CHAT_TEST_SETTINGS || LOCAL_SETTINGS;
  if (!fs.existsSync(p)) throw new Error(`FATAL: no settings file at ${p}. Copy config/chat-test.example.json to chat-test.local.json and fill it in.`);
  const s = JSON.parse(fs.readFileSync(p, "utf8"));
  const missing = ["port", "allow_folder", "expect_plugin", "release", "release_sha", "results_dir", "cr1_repo"].filter(k => s[k] === undefined || s[k] === "" || String(s[k]).startsWith("<"));
  if (missing.length) throw new Error(`FATAL: settings file ${p} is missing: ${missing.join(", ")}`);
  return s;
}

export async function connect(port) {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const page = targets.find(t => t.type === "page" && t.url.includes("claude.ai")) || targets.find(t => t.type === "page");
  if (!page) throw new Error("FATAL: no browser tab on the DevTools port");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => {
    const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params }));
    setTimeout(() => { if (pending.has(i)) { console.log("FROZEN: no reply to " + method); process.exit(3); } }, 45000);
  });
  const ev = async expr => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? null; };
  const clickAt = async (x, y) => {
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"])
      await send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" ? "none" : "left", buttons: type === "mousePressed" ? 1 : 0, clickCount: 1 });
  };
  return { ws, send, ev, clickAt, close: () => ws.close() };
}

// ---- Pure functions (also embedded in page scripts by toString, so no outside references) ----

// Which folders a folder request names, and whether it names only the one allowed folder.
// Accepts C:\x\y, C:/x/y, /Users/sample/x (a Mac) and ~/x/y spellings; compares case-insensitively.
export function folderDecision(promptTail, want) {
  const norm = s => s.split(String.fromCharCode(92)).join("/").replace(/\/+$/, "").toLowerCase();
  const w = norm(want);
  const home = (w.match(/^([a-z]:)?\/users\/[^/]+\//) || [""])[0];
  const lines = promptTail.split("\n").map(s => s.trim()).map(s => (s.startsWith("\u2013") || s.startsWith("-")) ? s.slice(1).trim() : s);
  const folders = [...new Set(lines.filter(s => /^(~|[A-Za-z]:)?[\\/][^\s]/.test(s) && !/^\/\//.test(s)))];
  if (!folders.length) return { ok: false, why: "NO_FOLDER_NAMED", folders };
  const same = f => { const n = norm(f); return n === w || (home && n.startsWith("~/") && home + n.slice(2) === w); };
  if (!folders.every(same)) return { ok: false, why: "OTHER_FOLDER", folders };
  return { ok: true, why: "MATCH", folders };
}

// Fill {folder}, {folder_label} and {computer} in a prompt.
export function fillPrompt(prompt, s) {
  return prompt.split("{folder}").join(s.allow_folder)
    .split("{folder_label}").join(s.folder_label || path.basename(s.allow_folder))
    .split("{computer}").join(s.computer_label || "this computer");
}

// Check a test set before anything runs. Returns a list of problems (empty = good).
export function validateSteps(steps) {
  const bad = [];
  if (!Array.isArray(steps) || !steps.length) return ["the test set is not a non-empty list"];
  if (!steps[0].version_probe) bad.push("the first step must be the version step (version_probe: true)");
  const ids = new Set();
  steps.forEach((s, i) => {
    const at = `step ${i + 1} (${s.id || "no id"})`;
    if (!s.id) bad.push(`${at}: no id`);
    else if (ids.has(s.id)) bad.push(`${at}: id used twice`);
    ids.add(s.id);
    if (!s.prompt) bad.push(`${at}: no prompt`);
    if (s.version_probe && s.issue) bad.push(`${at}: the version step belongs to no issue`);
    if (!s.version_probe && (!s.issue || ![].concat(s.issue).every(n => Number.isInteger(n)))) bad.push(`${at}: issue must be a cr1 issue number or a list of them`);
    if (s.same_chat && i === 0) bad.push(`${at}: the first step cannot continue a chat`);
    if (!s.same_chat && !/\{folder\}/.test(s.prompt || "")) bad.push(`${at}: a new chat must name the folder with {folder}`);
    if (/[A-Za-z]:\\|~[\\/]|\/Users\//.test(s.prompt || "")) bad.push(`${at}: write {folder}, not a real path`);
    const c = s.checks || {};
    for (const k of ["answer_must", "answer_must_any", "answer_must_not"]) {
      if (c[k] && !Array.isArray(c[k])) bad.push(`${at}: checks.${k} must be a list`);
      for (const p of c[k] || []) { try { toRegex(p); } catch (e) { bad.push(`${at}: bad pattern ${p}`); } }
    }
    if (!s.same_chat && !(c.answer_must || c.answer_must_any || c.manual)) bad.push(`${at}: no check at all`);
  });
  return bad;
}

// JavaScript has no inline (?i): a pattern that starts with (?i) gets the i flag instead.
export const toRegex = p => p.startsWith("(?i)") ? new RegExp(p.slice(4), "mi") : new RegExp(p, "m");

// Skills the activity text says were loaded or failed to load, as "name (plugin)".
// Two wordings seen: "Loaded skill\npeople-crm (command-room)" inside an opened group, and the
// summary line "Loaded tools, loaded the people-crm (command-room) skill" (from 2026-11-27).
export function skillsIn(activity) {
  const seen = new Set();
  const loaded = [...activity.matchAll(/Loaded skill\s*\n?\s*([\w:-]+) \(([\w-]+)\)/g), ...activity.matchAll(/loaded the ([\w:-]+) \(([\w-]+)\) skill/gi)]
    .map(m => ({ skill: m[1], plugin: m[2] })).filter(x => { const k = x.skill + "|" + x.plugin; if (seen.has(k)) return false; seen.add(k); return true; });
  const failed = [...activity.matchAll(/Couldn.t load skill\s*\n?\s*([\w:-]+) \(([\w-]+)\)/g)].map(m => ({ skill: m[1], plugin: m[2] }));
  return { loaded, failed };
}

// A chat that never reached the folder can still match loose wording ("I can't look up Elena"
// contains "Elena"). These catch it on every step, whatever the test set's own checks say.
// Found on the first live run, 2026-11-27.
export const NOT_REACHED = [
  /(isn.t|is not|wasn.t|was not|not) (linked|connected) to this chat/i,
  /(can.t|cannot|couldn.t|could not) (reach|open|access|see) (the|your) [^\n]{0,40}(folder|workspace|computer)/i,
  /(can.t|cannot|couldn.t|could not) find (a|the|your) (Command Room )?(folder|workspace)/i,
];
const NOT_REACHED_ACTIVITY = /Check for a Command Room folder in this session\s*\n\s*Failed/;
export function folderNotReached(answer, activity) {
  return NOT_REACHED.some(r => r.test(answer)) || NOT_REACHED_ACTIVITY.test(activity || "");
}

// Score one step. Returns {verdict, why[], answered_by}.
//  PASS          every automatic check held and nothing asks for a person
//  CHECK-BY-HAND automatic checks held, but the step names a manual or file check
//  FAIL          a check failed, the run did not finish, or the wrong plugin answered
export function scoreStep(step, row, settings) {
  const c = step.checks || {}, why = [];
  if (!row) return { verdict: "NOT RUN", why: ["no result"], answered_by: "" };
  if (row.status !== "ok") why.push("status " + row.status);
  const a = row.answer || "", act = row.activity || "";
  const { loaded, failed } = skillsIn(act);
  const answered_by = !act ? "no activity captured" : loaded.length ? loaded.map(x => `${x.skill} (${x.plugin})`).join(", ") : "no skill loaded";
  // The version step only has to name the release; plain Claude reading the plugin file is fine.
  if (step.version_probe) {
    if (row.status !== "ok") return { verdict: "FAIL", why, answered_by };
    (c.answer_must || []).forEach(p => { if (!toRegex(p).test(a)) why.push("answer lacks /" + p + "/"); });
    return { verdict: why.length ? "FAIL" : "PASS", why, answered_by };
  }
  if (!step.same_chat) {
    if (!act) why.push("no activity captured, cannot tell which plugin answered");
    else if (!loaded.length) why.push("plain Claude answered, no Command Room skill");
    else if (!loaded.some(x => x.plugin === settings.expect_plugin)) why.push(`not answered by ${settings.expect_plugin}`);
  }
  if (folderNotReached(a, step.same_chat ? "" : act)) why.push("the chat did not reach the folder");
  if (failed.length) why.push("a skill failed to load: " + failed.map(x => `${x.skill} (${x.plugin})`).join(", "));
  (c.answer_must || []).forEach(p => { if (!toRegex(p).test(a)) why.push("answer lacks /" + p + "/"); });
  if (c.answer_must_any && !c.answer_must_any.some(p => toRegex(p).test(a))) why.push("answer lacks any of " + c.answer_must_any.join(" | "));
  (c.answer_must_not || []).forEach(p => { if (toRegex(p).test(a)) why.push("answer has /" + p + "/"); });
  const verdict = why.length ? "FAIL" : (c.manual || c.file_check ? "CHECK-BY-HAND" : "PASS");
  return { verdict, why, answered_by };
}

// Roll steps up to issues.
//  CLEAR PASS   every step for the issue PASS and the test set says these steps are the issue's
//               whole acceptance check (closes: true on every step). Only these may close on their own.
//  NEEDS EYES   nothing failed, but a person must look (a by-hand check, or closes is not set)
//  FAIL         any step failed
//  NOT RUN      a step has no result
export function rollUp(steps, scored) {
  const byIssue = new Map();
  steps.forEach((s, i) => [].concat(s.issue || []).forEach(n => {
    if (!byIssue.has(n)) byIssue.set(n, []);
    byIssue.get(n).push({ step: s, score: scored[i] });
  }));
  const out = [];
  for (const [issue, items] of byIssue) {
    const v = items.map(x => x.score.verdict);
    let verdict, why = [];
    if (v.includes("NOT RUN")) { verdict = "NOT RUN"; why.push("a step did not run"); }
    else if (v.includes("FAIL")) { verdict = "FAIL"; items.filter(x => x.score.verdict === "FAIL").forEach(x => why.push(`${x.step.id}: ${x.score.why.join("; ")}`)); }
    else if (v.includes("CHECK-BY-HAND")) { verdict = "NEEDS EYES"; items.filter(x => x.score.verdict === "CHECK-BY-HAND").forEach(x => why.push(`${x.step.id}: ${x.step.checks.manual || x.step.checks.file_check}`)); }
    else if (!items.every(x => x.step.closes === true)) { verdict = "NEEDS EYES"; why.push("passed, but the test set does not say these steps cover the whole acceptance check"); }
    else verdict = "CLEAR PASS";
    out.push({ issue, verdict, why, steps: items.map(x => ({ id: x.step.id, verdict: x.score.verdict, answered_by: x.score.answered_by, url: x.score.url })) });
  }
  return out.sort((a, b) => a.issue - b.issue);
}
