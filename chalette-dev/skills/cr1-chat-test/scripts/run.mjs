// Run a test set in claude.ai chat through Chrome's DevTools port.
//   node run.mjs <steps.json> <results.json>
// Resumes: steps already "ok" in results.json are skipped. A same-chat step whose chat broke
// is recorded as "skipped_chain_broken", never run in a fresh chat.
import fs from "node:fs";
import { loadSettings, connect, sleep, folderDecision, fillPrompt, validateSteps } from "./lib.mjs";

const S = loadSettings();
const [stepsFile, outFile] = process.argv.slice(2);
if (!stepsFile || !outFile) { console.log("usage: node run.mjs <steps.json> <results.json>"); process.exit(2); }
const steps = JSON.parse(fs.readFileSync(stepsFile, "utf8"));
const problems = validateSteps(steps);
if (problems.length) { console.log("FATAL: the test set has problems:\n- " + problems.join("\n- ")); process.exit(2); }
const results = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : [];
const latest = id => [...results].reverse().find(r => r.id === id);
const c = await connect(S.port);
const goto = async url => { await c.send("Page.navigate", { url }); await sleep(3500); };

// The folder request is checked in the page with the same function the self-test checks.
const ALLOW = `(()=>{const folderDecision=${folderDecision.toString()};
  const m=(document.querySelector('main')||document.body).innerText;
  const i=m.lastIndexOf('Claude wants to use a folder on your computer'); if(i<0) return 'NO_FOLDER_PROMPT';
  const d=folderDecision(m.slice(i), ${JSON.stringify(S.allow_folder)}); if(!d.ok) return d.why+' '+JSON.stringify(d.folders);
  const b=[...document.querySelectorAll('main button')].find(b=>b.innerText.trim().startsWith('Allow for this session'));
  if(!b) return 'NO_BUTTON'; b.click(); return 'ALLOWED';})()`;
// folder: a folder request is waiting (the "finished" signal reads true while one waits, so check it apart).
const STATE = `(()=>{const s=[...document.querySelectorAll('[data-is-streaming]')];const last=s[s.length-1];
  const m=(document.querySelector('main')||document.body).innerText;
  const folder=m.lastIndexOf('Claude wants to use a folder on your computer')>Math.max(m.lastIndexOf('You said:'),0) && !![...document.querySelectorAll('main button')].find(b=>b.innerText.trim().startsWith('Allow for this session'));
  const ni=last?/Needs your input\\s*$/.test(last.innerText.trim()):false;
  const row=last&&last.closest('[data-testid="transcript-row"]');
  const actions=!!(row&&row.querySelector('[data-testid="message-actions"]'));
  const rows=!!document.querySelector('[data-testid="transcript-row"]');
  return JSON.stringify({n:s.length,streaming:last?last.getAttribute('data-is-streaming'):null,len:last?last.innerText.length:0,
    stop:!!document.querySelector('button[aria-label*="Stop" i]'),folder,ni,actions,rows,url:location.href});})()`;
// Finished = not streaming, no Stop button, length steady for two looks, AND the reply's action
// bar (copy, retry) is showing. Without the action bar a reply that paused between tool calls
// read as finished (2026-11-27 live run). If the page has no transcript rows at all, the markup
// has changed: fall back to the steady-length rule and record it.
const done = st => st.streaming === "false" && !st.stop && (st.actions || !st.rows);
const ANSWER = `(()=>{const s=[...document.querySelectorAll('[data-is-streaming]')];const last=s[s.length-1];return last?last.innerText:''})()`;
const HUMANCHECK = `/verify you are human|unusual activity|checking your browser/i.test(document.body.innerText.slice(0,3000))`;
const LIMIT = `(()=>{const c=document.body.cloneNode(true);c.querySelectorAll('[data-is-streaming],[data-testid="user-message"]').forEach(e=>e.remove());return (c.innerText.match(/(you.ve (hit|reached) your[^\\n]{0,60}limit|reached your usage limit|limit (will )?resets?[^\\n]{0,40}|out of (free )?messages)/i)||[''])[0]})()`;
const SIGNED_OUT = `/\\/login|\\/signup/.test(location.pathname)`;

async function ask(prompt, timeoutS, sameChat) {
  if (!sameChat) await goto("https://claude.ai/new");
  if (await c.ev(SIGNED_OUT)) return { status: "signed_out" };
  if (await c.ev(HUMANCHECK)) return { status: "human_check" };
  const before = JSON.parse(await c.ev(STATE)).n;
  const focused = await c.ev(`(()=>{const e=document.querySelector('div[contenteditable="true"]');if(!e)return false;e.focus();return true})()`);
  if (!focused) return { status: "no_composer" };
  await c.send("Input.insertText", { text: prompt });
  await sleep(600);
  const clicked = await c.ev(`(()=>{const b=document.querySelector('button[aria-label*="Send"]');if(b&&!b.disabled){b.click();return true}return false})()`);
  if (!clicked) return { status: "no_send_button" };
  const t0 = Date.now(), secs = () => Math.round((Date.now() - t0) / 1000);
  let stable = 0, lastLen = -1, st = null, allowed = [], allowNote = null, allowedOnce = false;
  while (secs() < timeoutS) {
    await sleep(2000);
    st = JSON.parse(await c.ev(STATE));
    if (st.folder || st.ni) {
      if (st.folder && !allowedOnce) {
        const a = await c.ev(ALLOW);
        if (a === "ALLOWED") { allowed.push(secs()); allowedOnce = true; stable = 0; lastLen = -1; await sleep(3000); continue; }
        allowNote = a;
      }
      if (st.folder && allowedOnce) allowNote = "a second folder request after one was allowed";
      if (allowNote || st.ni) break;
    }
    if (st.n > before && done(st)) { stable = st.len === lastLen ? stable + 1 : 0; if (stable >= 2 && st.len > 0) break; }
    lastLen = st.len;
    const lim = await c.ev(LIMIT); if (lim) return { status: "limit", note: lim, seconds: secs() };
  }
  const answer = await c.ev(ANSWER);
  if (st && (st.ni || st.folder)) return { status: "needs_input", seconds: secs(), answer, url: st.url, allow_note: allowNote, folder_allowed_at: allowed };
  const finished = st && st.n > before && done(st);
  return { status: finished ? "ok" : "timeout", seconds: secs(), answer, url: st?.url, folder_allowed_at: allowed, ...(st && !st.rows ? { note: "page markup changed: no transcript rows, finished by steady length only" } : {}) };
}

let chainOk = true;
for (let i = 0; i < steps.length; i++) {
  const s = steps[i];
  const prior = latest(s.id);
  if (prior && prior.status === "ok") { chainOk = true; continue; }
  if (s.same_chat) {
    const prev = latest(steps[i - 1].id);
    if (!chainOk || !prev || prev.status !== "ok" || !prev.url) {
      const row = { id: s.id, at: new Date().toISOString(), status: "skipped_chain_broken", note: `the chat from ${steps[i - 1].id} did not finish` };
      results.push(row); fs.writeFileSync(outFile, JSON.stringify(results, null, 1));
      console.log(s.id, row.status); chainOk = false; continue;
    }
    const here = await c.ev("location.href");
    if (here !== prev.url) { await goto(prev.url); await sleep(3000); }
  }
  let r;
  try { r = await ask(fillPrompt(s.prompt, S), s.timeout_s || 300, !!s.same_chat); } catch (e) { r = { status: "error", note: String(e) }; }
  const row = { id: s.id, issue: s.issue, at: new Date().toISOString(), ...r };
  results.push(row); fs.writeFileSync(outFile, JSON.stringify(results, null, 1));
  chainOk = r.status === "ok";
  console.log(s.id, r.status, r.seconds ?? "", (r.note || r.allow_note || "").slice(0, 120));
  if (["human_check", "limit", "no_composer", "signed_out"].includes(r.status)) { console.log("STOP:", r.status); break; }
  await sleep(2500);
}
c.close();
