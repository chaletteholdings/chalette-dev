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
  const actions=!!(row&&row.querySelector('[data-testid="action-bar-retry"]'));
  const working=!!(row&&row.querySelector('[data-testid="TurnStatusClayMark"]'));
  const rows=!!document.querySelector('[data-testid="transcript-row"]');
  return JSON.stringify({n:s.length,streaming:last?last.getAttribute('data-is-streaming'):null,len:last?last.innerText.length:0,
    stop:!!document.querySelector('button[aria-label*="Stop" i]'),folder,ni,actions,working,rows,url:location.href});})()`;
// Finished = not streaming, no Stop button, no working mark, length steady for two looks, AND the
// reply's retry button is showing. Watched live 2026-11-27: the copy bar shows from the first
// word, but the retry button appears only once the whole reply is done. Without it, replies that
// paused between tool calls read as finished. If the page has no transcript rows at all, the
// markup has changed: fall back to the steady-length rule and record it.
const done = st => st.streaming === "false" && !st.stop && !st.working && (st.actions || !st.rows);

// Weekly usage, as the page's own banner states it ("You've used 98% of your weekly limit").
const USAGE = `(()=>{const m=document.body.innerText.match(/used (\\d+)% of your weekly limit/i);return m?Number(m[1]):-1})()`;
const STOP_AT = Number(S.stop_at_usage_percent || 95);

// Tick this computer in the chat's + > Devices menu, so the chat can reach the folder. Returns
// "ON" when ticked, or why not. The menu is read by role, not by position, and by textContent:
// innerText drops letters while the submenu animates in (seen 2026-11-27).
async function pickDevice(name) {
  const pos = async sel => JSON.parse(await c.ev(`(()=>{const e=${sel};if(!e)return 'null';e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return JSON.stringify([r.x+r.width/2,r.y+r.height/2])})()`));
  const esc = async () => { for (const type of ["keyDown", "keyUp"]) await c.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); };
  // Wait for the page to be ready (a click before it hydrates opens nothing), then open the menu,
  // trying twice.
  for (let k = 0; k < 20 && !(await c.ev(`!!document.querySelector('div[contenteditable="true"]')`)); k++) await sleep(500);
  // No backslashes in page code built from template strings: they get eaten on the way in.
  const devSel = `[...document.querySelectorAll('[role=menuitem]')].find(x=>x.textContent.includes('Devices'))`;
  let dev = null;
  for (let attempt = 0; attempt < 2 && !dev; attempt++) {
    const plus = await pos(`document.querySelector('[data-testid="chat-input-attach"]')`);
    if (!plus) return "NO_PLUS_MENU";
    await c.clickAt(...plus); await sleep(1500);
    dev = await pos(devSel);
    if (process.env.CR1_CHAT_TEST_DEBUG) console.log("menu", plus, await c.ev(`JSON.stringify([...document.querySelectorAll('[role=menuitem]')].map(e=>e.textContent))`), devSel);
    if (!dev) { await esc(); await sleep(800); }
  }
  if (!dev) { await esc(); return "NO_DEVICES_ITEM"; }
  await c.clickAt(...dev); await sleep(1500);
  const item = `[...document.querySelectorAll('[role=menuitemcheckbox]')].find(x=>[...x.querySelectorAll('*')].some(x=>!x.children.length&&x.textContent.trim()===${JSON.stringify(name)}))`;
  const info = JSON.parse(await c.ev(`(()=>{const e=${item};return e?JSON.stringify({checked:e.getAttribute('aria-checked'),text:e.textContent.trim()}):'null'})()`));
  if (!info) { await esc(); return "DEVICE_NOT_LISTED"; }
  if (/not connected/i.test(info.text)) { await esc(); return "DEVICE_NOT_CONNECTED " + info.text; }
  if (info.checked !== "true") { await c.clickAt(...await pos(item)); await sleep(1200); }
  const now = await c.ev(`(()=>{const e=${item};return e?e.getAttribute('aria-checked'):'gone'})()`);
  await esc(); await sleep(400); await esc(); await sleep(400);
  return now === "true" || now === "gone" ? "ON" : "DID_NOT_TICK";
}
const ANSWER = `(()=>{const s=[...document.querySelectorAll('[data-is-streaming]')];const last=s[s.length-1];return last?last.innerText:''})()`;
const HUMANCHECK = `/verify you are human|unusual activity|checking your browser/i.test(document.body.innerText.slice(0,3000))`;
const LIMIT = `(()=>{const c=document.body.cloneNode(true);c.querySelectorAll('[data-is-streaming],[data-testid="user-message"]').forEach(e=>e.remove());return (c.innerText.match(/(you.ve (hit|reached) your[^\\n]{0,60}limit|reached your usage limit|limit (will )?resets?[^\\n]{0,40}|out of (free )?messages)/i)||[''])[0]})()`;
const SIGNED_OUT = `/\\/login|\\/signup/.test(location.pathname)`;

async function ask(prompt, timeoutS, sameChat) {
  if (!sameChat) await goto("https://claude.ai/new");
  if (await c.ev(SIGNED_OUT)) return { status: "signed_out" };
  if (await c.ev(HUMANCHECK)) return { status: "human_check" };
  const used = await c.ev(USAGE);
  if (used >= STOP_AT) return { status: "limit", note: `weekly usage at ${used}% (stop_at_usage_percent ${STOP_AT})` };
  if (!sameChat && S.device) {
    const d = await pickDevice(S.device);
    if (d !== "ON") return { status: "device_not_connected", note: d };
  }
  const before = JSON.parse(await c.ev(STATE)).n;
  const focused = await c.ev(`(()=>{const e=document.querySelector('div[contenteditable="true"]');if(!e)return false;e.focus();return true})()`);
  if (!focused) return { status: "no_composer" };
  await c.send("Input.insertText", { text: prompt });
  await sleep(600);
  const clicked = await c.ev(`(()=>{const b=document.querySelector('[data-testid="chat-input-send"]')||document.querySelector('button[aria-label*="Send"]');if(b&&!b.disabled){b.click();return true}return false})()`);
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
  if (["human_check", "limit", "no_composer", "signed_out", "device_not_connected"].includes(r.status)) { console.log("STOP:", r.status); break; }
  await sleep(2500);
}
c.close();
