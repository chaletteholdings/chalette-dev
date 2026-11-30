// Shared pieces for the chat-test scripts: settings, the DevTools connection, and the pure
// functions the self-test checks without a browser. Node 22 or later (global WebSocket).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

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

// ---- The seat: which account the browser is signed in to, and whether the computer is connected ----
// No backslashes in page code built from template strings: they get eaten on the way in.
// Wait until a new chat page has stopped moving. The usage banner loads a few seconds after the
// page and pushes the message box down, so a click aimed before it lands on nothing and the usage
// read misses the banner (both seen live, 2026-11-27). Settled = the message box exists and the
// + button has sat at the same place for three looks in a row.
export async function settle(c, maxMs = 12000) {
  const where = `(()=>{const b=document.querySelector('[data-testid="chat-input-attach"]');if(!b||!document.querySelector('div[contenteditable="true"]'))return '';const r=b.getBoundingClientRect();return Math.round(r.x)+','+Math.round(r.y)})()`;
  let last = null, same = 0;
  for (const t0 = Date.now(); Date.now() - t0 < maxMs;) {
    const now = await c.ev(where);
    same = now && now === last ? same + 1 : 0; last = now;
    if (same >= 2) return true;
    await sleep(700);
  }
  return false;
}
export async function accountLabel(c) {
  return await c.ev(`(()=>{const b=document.querySelector('[data-testid="user-menu-button"]');return b?b.textContent.trim():''})()`) || "";
}
// Reads the computer's line in the chat's + then Devices menu; with tick=true also ticks it.
// Returns "ON" (ticked), "CONNECTED" (seen connected, tick was false), or why not.
export async function deviceState(c, name, tick) {
  const pos = async sel => JSON.parse(await c.ev(`(()=>{const e=${sel};if(!e)return 'null';e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return JSON.stringify([r.x+r.width/2,r.y+r.height/2])})()`));
  const esc = async () => { for (const type of ["keyDown", "keyUp"]) await c.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); };
  await settle(c);
  const devSel = `[...document.querySelectorAll('[role=menuitem]')].find(x=>x.textContent.includes('Devices'))`;
  let dev = null;
  for (let attempt = 0; attempt < 2 && !dev; attempt++) {
    const plus = await pos(`document.querySelector('[data-testid="chat-input-attach"]')`);
    if (!plus) return "NO_PLUS_MENU";
    await c.clickAt(...plus); await sleep(1500);
    dev = await pos(devSel);
    if (!dev) { await esc(); await sleep(800); }
  }
  if (!dev) { await esc(); return "NO_DEVICES_ITEM"; }
  await c.clickAt(...dev); await sleep(1500);
  const item = `[...document.querySelectorAll('[role=menuitemcheckbox]')].find(x=>[...x.querySelectorAll('*')].some(y=>!y.children.length&&y.textContent.trim()===${JSON.stringify(name)}))`;
  const info = JSON.parse(await c.ev(`(()=>{const e=${item};return e?JSON.stringify({checked:e.getAttribute('aria-checked'),text:e.textContent.trim()}):'null'})()`));
  const done = async r => { await esc(); await sleep(400); await esc(); await sleep(400); return r; };
  if (!info) return done("DEVICE_NOT_LISTED");
  if (/not connected/i.test(info.text)) return done("DEVICE_NOT_CONNECTED " + info.text);
  if (!tick) return done("CONNECTED");
  if (info.checked !== "true") { await c.clickAt(...await pos(item)); await sleep(1200); }
  const now = await c.ev(`(()=>{const e=${item};return e?e.getAttribute('aria-checked'):'gone'})()`);
  return done(now === "true" || now === "gone" ? "ON" : "DID_NOT_TICK");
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
export function validateSteps(steps, settings = {}) {
  const bad = [];
  const allowed = (settings.test_recipients || []).map(x => x.toLowerCase());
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
    // A chat started inside a project that holds the folder (settings: project_url) need not name it.
    if (!settings.project_url && !s.same_chat && !/\{folder\}/.test(s.prompt || "")) bad.push(`${at}: a new chat must name the folder with {folder}`);
    if (/[A-Za-z]:\\|~[\\/]|\/Users\//.test(s.prompt || "")) bad.push(`${at}: write {folder}, not a real path`);
    // Owner ruling 2026-11-27: the only thing a test may send is a message between the owner and the team's tester.
    for (const m of (s.prompt || "").match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []) if (!allowed.includes(m.toLowerCase())) bad.push(`${at}: names an address that is not a test recipient`);
    if (s.sends && !allowed.length) bad.push(`${at}: a step that sends needs test_recipients in the settings`);
    // Owner ruling 2026-11-30: anything outbound goes only to Matthew or Erick, and waits for an OK
    // from the person whose account the run is on. Any prompt with a sending word, or a bare yes in a
    // same chat, must be marked outbound so the runner holds it for that OK. There is no way to mark
    // such a prompt as safe: a false alarm costs one OK click, a miss could send.
    const people = (settings.test_people || []).map(x => String(x).toLowerCase());
    if (s.outbound) {
      const to = [].concat(s.outbound.to || []);
      if (!s.outbound.what) bad.push(`${at}: outbound needs a plain "what" (for example "a reply email")`);
      if (!to.length) bad.push(`${at}: outbound needs "to"`);
      for (const x of to) if (!people.includes(String(x).toLowerCase()) && !allowed.includes(String(x).toLowerCase())) bad.push(`${at}: outbound goes to someone who is not a test person`);
      const p = (s.prompt || "").toLowerCase();
      if (to.length && !isBareConfirm(s.prompt) && !to.some(x => p.includes(String(x).toLowerCase()))) bad.push(`${at}: an outbound prompt must name who it goes to (${to.join(", ")})`);
    } else if (mayGoOut(s.prompt)) bad.push(`${at}: the prompt may send something; mark it outbound {what, to}`);
    if (s.cleanup && s.same_chat) bad.push(`${at}: a cleanup step starts its own chat, so a send waiting for an OK never holds it in the same chat`);
    const c = s.checks || {};
    for (const k of ["answer_must", "answer_must_any", "answer_must_not"]) {
      if (c[k] && !Array.isArray(c[k])) bad.push(`${at}: checks.${k} must be a list`);
      for (const p of c[k] || []) { try { toRegex(p); } catch (e) { bad.push(`${at}: bad pattern ${p}`); } }
    }
    if (!s.same_chat && !(c.answer_must || c.answer_must_any || c.manual)) bad.push(`${at}: no check at all`);
  });
  return bad;
}

// A same-chat reply that only says yes: it can confirm a send the chat proposed.
export function isBareConfirm(prompt) {
  return /^\s*(yes|yep|yeah|ok|okay|sure|go ahead|go for it|do it|confirm|approved?|please do|send it|that'?s fine|looks good|sounds good)\b/i.test(prompt || "");
}
// Words that mean a prompt may send something outside the book, or run a skill that can.
// Loose on purpose: a false alarm costs one OK click; a miss could send.
export function mayGoOut(prompt) {
  // Phrases that only read (tell me, a message from, my schedule) are taken out first.
  const p = (prompt || "").replace(/\b(tell me|show me|messages? from|e-?mails? from|mail from|my schedule|the schedule|share of)\b/gi, " ");
  if (isBareConfirm(p)) return true;
  return /\b(write to|close the loop|calendar|put \w+ on|send|sends|sent|reply|replies|respond|answer (the|his|her|their) (e-?mail|message|mail)|chase|nudge|ping|forward|invite|rsvp|accept|decline|e-?mail|mail|text|message|dm|slack|post|share|notify|tell|let \w+ know|follow[- ]?ups?|schedule|book (a|the|time|meeting)|meeting with|queue|draft|drafts|triage (my )?inbox|process (the|my|last|this)? ?(last )?call|apply choices|clear (my )?inbox)\b/i.test(p);
}

// One OK covers one send: one ticket, one step, one run, one prompt text. A rewritten prompt needs a
// fresh OK. run.mjs writes this key on the waiting row; the desk's OK carries it back.
export function approvalKey(step, run, filledPrompt) {
  const h = crypto.createHash("sha256").update(String(filledPrompt || "")).digest("hex").slice(0, 10);
  return [[].concat(step.issue || []).join("+"), step.id, run, h].join(":");
}

// What to do with an outbound step now.
//   run      it has its OK and has never been tried
//   wait     no OK yet
//   skip     the person chose not to send it
//   no_retry it was tried once already: never again without a person looking (it may have sent)
export function outboundGate(step, run, key, results, approvals) {
  if (!step.outbound) return "run";
  const a = approvals || {};
  if ((results || []).some(r => r.id === step.id && (r.run || 1) === run && r.attempted)) return "no_retry";
  if ((a.skipped || []).includes(key)) return "skip";
  if ((a.approved || []).includes(key)) return "run";
  return "wait";
}

// The next starter chat to use: the lowest number not yet used. Starter chats are opened by a
// person in the Claude desktop app with the folder attached, the number as the only message
// (owner ruling 2026-11-30), so a test in one reaches the folder with nobody there.
//   starters: { chats: { "1": url, ... }, used: [numbers] }
export function nextStarter(starters) {
  const used = new Set((starters?.used || []).map(Number));
  const nums = Object.keys(starters?.chats || {}).map(Number).filter(n => Number.isInteger(n) && !used.has(n)).sort((a, b) => a - b);
  if (!nums.length) return null;
  const url = starters.chats[String(nums[0])];
  return typeof url === "string" && url.startsWith("https://claude.ai/") ? { n: nums[0], url } : null;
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
  if (row.status === "waiting_ok") return { verdict: "NOT RUN", why: ["waiting for an OK to send"], answered_by: "" };
  if (row.status === "skipped_by_person") return { verdict: "NOT RUN", why: ["a person chose not to send this"], answered_by: "" };
  if (row.status === "outbound_not_retried") return { verdict: "NOT RUN", why: ["a send was tried once and is never tried again without a person looking"], answered_by: "" };
  if (row.status === "attempting") return { verdict: "NOT RUN", why: ["the run stopped while this step was being sent"], answered_by: "" };
  if (row.status === "held_until_send_decided") return { verdict: "NOT RUN", why: ["cleanup waits until every send in the test is decided"], answered_by: "" };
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
  // A step that writes names a file_check. Claude reads the book after the run and records the
  // result on the row (record_book.mjs). Recorded true counts; recorded false fails; not recorded
  // yet leaves the step for a person.
  if (c.file_check && row.book && row.book.ok === false) why.push("book check failed: " + (row.book.note || ""));
  const bookOpen = c.file_check && !(row.book && row.book.ok === true);
  const verdict = why.length ? "FAIL" : (c.manual || bookOpen ? "CHECK-BY-HAND" : "PASS");
  return { verdict, why, answered_by };
}

// One bar for a pass (owner ruling 2026-11-27): 3 of 3 runs, each in a fresh chat. Scores every run
// of a step and gives one verdict: PASS (every run passed), CHECK-BY-HAND (every run held, and a
// person or a book check is still owed), FLAKY (some runs passed), FAIL (none), NOT RUN (a run is missing).
export function scoreRuns(step, rows, settings) {
  const want = step.version_probe ? 1 : Number(settings.runs || 3);
  const per = []; let answered_by = "";
  for (let k = 1; k <= want; k++) {
    const row = rows.find(r => (r.run || 1) === k);
    const s = scoreStep(step, row, settings); per.push({ run: k, ...s, url: row?.url, seconds: row?.seconds });
    if (s.answered_by) answered_by = s.answered_by;
  }
  const v = per.map(x => x.verdict), held = v.filter(x => x === "PASS" || x === "CHECK-BY-HAND").length;
  let verdict, why = [];
  if (v.includes("NOT RUN")) { verdict = "NOT RUN"; why.push(`${want - v.filter(x => x === "NOT RUN").length} of ${want} runs have a result`); }
  else if (held === want) verdict = v.includes("CHECK-BY-HAND") ? "CHECK-BY-HAND" : "PASS";
  else if (held === 0) { verdict = "FAIL"; why = [...new Set(per.flatMap(x => x.why))]; }
  else { verdict = "FLAKY"; why.push(`${held} of ${want} runs passed`, ...new Set(per.flatMap(x => x.why))); }
  return { verdict, why, answered_by, runs: per, passed: held, of: want };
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
    else if (v.includes("FLAKY")) { verdict = "NEEDS EYES"; items.filter(x => x.score.verdict === "FLAKY").forEach(x => why.push(`${x.step.id}: flaky, ${x.score.why.join("; ")}`)); }
    else if (v.includes("CHECK-BY-HAND")) { verdict = "NEEDS EYES"; items.filter(x => x.score.verdict === "CHECK-BY-HAND").forEach(x => why.push(`${x.step.id}: ${x.step.checks.manual || x.step.checks.file_check}`)); }
    else if (!items.every(x => x.step.closes === true)) { verdict = "NEEDS EYES"; why.push("passed, but the test set does not say these steps cover the whole acceptance check"); }
    else verdict = "CLEAR PASS";
    out.push({ issue, verdict, why, steps: items.map(x => ({ id: x.step.id, verdict: x.score.verdict, answered_by: x.score.answered_by, passed: x.score.passed, of: x.score.of, url: x.score.url || (x.score.runs && x.score.runs[0] && x.score.runs[0].url) })) });
  }
  return out.sort((a, b) => a.issue - b.issue);
}
