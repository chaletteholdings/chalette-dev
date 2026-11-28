// Run a test set in claude.ai chat through Chrome's DevTools port.
//   node run.mjs <steps.json> <results.json>
// Every step runs 3 times (settings: runs), each run in a fresh chat; the version step runs once.
// Resumes: runs already "ok" in results.json are skipped. A same-chat step whose chat broke
// is recorded as "skipped_chain_broken", never run in a fresh chat.
import fs from "node:fs";
import { loadSettings, connect, sleep, folderDecision, fillPrompt, validateSteps, accountLabel, deviceState, settle } from "./lib.mjs";

const S = loadSettings();
const S_ALLOW = S.allow_folder;
// Where a fresh chat starts. A project the person has given the folder to (settings: project_url)
// starts chats that already hold the folder, so no folder request waits for a click.
const NEW_URL = S.project_url || "https://claude.ai/new";
const [stepsFile, outFile] = process.argv.slice(2);
if (!stepsFile || !outFile) { console.log("usage: node run.mjs <steps.json> <results.json>"); process.exit(2); }
const steps = JSON.parse(fs.readFileSync(stepsFile, "utf8"));
const problems = validateSteps(steps, S);
if (problems.length) { console.log("FATAL: the test set has problems:\n- " + problems.join("\n- ")); process.exit(2); }
const results = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : [];
const c = await connect(S.port);
const goto = async url => { await c.send("Page.navigate", { url }); await sleep(3500); };

// A permission request is never approved by this script: approving one is the person's to do.
// The script only reads which folder a request names, so the result can say whether it is the
// expected folder, and then stops that step as "needs_input".
const FOLDER_ASKED = `(()=>{const folderDecision=${folderDecision.toString()};
  const m=(document.querySelector('main')||document.body).innerText;
  const i=m.lastIndexOf('Claude wants to use a folder on your computer'); if(i<0) return 'NO_FOLDER_PROMPT';
  const d=folderDecision(m.slice(i), ${JSON.stringify(S_ALLOW)}); return (d.ok?'EXPECTED_FOLDER ':d.why+' ')+JSON.stringify(d.folders);})()`;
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
const STOP_AT = Number(S.stop_at_usage_percent || 97);

const ANSWER = `(()=>{const s=[...document.querySelectorAll('[data-is-streaming]')];const last=s[s.length-1];return last?last.innerText:''})()`;
const HUMANCHECK = `/verify you are human|unusual activity|checking your browser/i.test(document.body.innerText.slice(0,3000))`;
const LIMIT = `(()=>{const c=document.body.cloneNode(true);c.querySelectorAll('[data-is-streaming],[data-testid="user-message"]').forEach(e=>e.remove());return (c.innerText.match(/(you.ve (hit|reached) your[^\\n]{0,60}limit|reached your usage limit|limit (will )?resets?[^\\n]{0,40}|out of (free )?messages)/i)||[''])[0]})()`;
const SIGNED_OUT = `/\\/login|\\/signup/.test(location.pathname)`;

async function ask(prompt, timeoutS, sameChat) {
  if (!sameChat) { await goto(NEW_URL); await settle(c); }
  if (await c.ev(SIGNED_OUT)) return { status: "signed_out" };
  if (await c.ev(HUMANCHECK)) return { status: "human_check" };
  const used = await c.ev(USAGE);
  if (used >= STOP_AT) return { status: "limit", note: `weekly usage at ${used}% (stop_at_usage_percent ${STOP_AT})` };
  if (!sameChat && S.device) {
    const d = await deviceState(c, S.device, true);
    if (d !== "ON") return { status: "device_not_connected", note: d };
  }
  const before = JSON.parse(await c.ev(STATE)).n;
  const focused = await c.ev(`(()=>{const e=document.querySelector('div[contenteditable="true"]');if(!e)return false;e.focus();return true})()`);
  if (!focused) return { status: "no_composer" };
  // The message box keeps an unsent draft. A draft left by an earlier stopped step was sent together
  // with the next prompt, doubling it (seen 2026-11-27). Empty the box first, and refuse to type into
  // a box that would not empty.
  const boxLen = `(()=>{const e=document.querySelector('div[contenteditable="true"]');return e?e.innerText.trim().length:-1})()`;
  if (await c.ev(boxLen) > 0) {
    for (const type of ["keyDown", "keyUp"]) await c.send("Input.dispatchKeyEvent", { type, key: "a", code: "KeyA", windowsVirtualKeyCode: 65, modifiers: 2, commands: type === "keyDown" ? ["selectAll"] : [] });
    for (const type of ["keyDown", "keyUp"]) await c.send("Input.dispatchKeyEvent", { type, key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
    await sleep(400);
    if (await c.ev(boxLen) > 0) return { status: "no_composer", note: "the message box held an old draft and would not empty" };
  }
  await c.send("Input.insertText", { text: prompt });
  await sleep(600);
  // A scripted .click() on the send button did nothing on one account (2026-11-27), so use a real
  // mouse click, then check the message left the box; one retry.
  const sendPos = `(()=>{const b=document.querySelector('[data-testid="chat-input-send"]')||document.querySelector('button[aria-label*="Send"]');if(!b||b.disabled)return 'null';const r=b.getBoundingClientRect();return JSON.stringify([r.x+r.width/2,r.y+r.height/2])})()`;
  const userBefore = await c.ev(`document.querySelectorAll('[data-testid="user-message"]').length`), newChat = !sameChat, startPath = await c.ev("location.pathname");
  let went = false;
  for (let attempt = 0; attempt < 2 && !went; attempt++) {
    const p = JSON.parse(await c.ev(sendPos));
    if (!p) return { status: "no_send_button" };
    await c.clickAt(p[0], p[1]);
    for (let k = 0; k < 8 && !went; k++) { await sleep(1000); went = await c.ev(`(()=>document.querySelectorAll('[data-testid="user-message"]').length>${userBefore}||(${newChat}&&location.pathname!==${JSON.stringify(startPath)}))()`); }
  }
  if (!went) return { status: "not_sent", note: "the message stayed in the box after two clicks on send" };
  const t0 = Date.now(), secs = () => Math.round((Date.now() - t0) / 1000);
  let stable = 0, lastLen = -1, st = null, approvedByPerson = [], allowNote = null, waitedFrom = 0, waited = 0;
  // Time spent waiting for a person does not count against the step's own time limit.
  while (secs() - waited - (allowNote ? secs() - waitedFrom : 0) < timeoutS) {
    await sleep(2000);
    st = JSON.parse(await c.ev(STATE));
    if (st.folder || st.ni) {
      // Wait a little for a person at the screen to approve; never click it here.
      if (st.folder && !allowNote) { allowNote = "a folder request is waiting for a person: " + await c.ev(FOLDER_ASKED); waitedFrom = secs(); }
      if (st.ni && !st.folder && !allowNote) { allowNote = "a permission request is waiting for a person"; waitedFrom = secs(); }
      if (secs() - waitedFrom < Number(S.wait_for_person_s || 0)) continue;
      break;
    }
    if (allowNote) { approvedByPerson.push(secs()); waited += secs() - waitedFrom; allowNote = null; stable = 0; lastLen = -1; }
    if (st.n > before && done(st)) { stable = st.len === lastLen ? stable + 1 : 0; if (stable >= 2 && st.len > 0) break; }
    lastLen = st.len;
    const lim = await c.ev(LIMIT); if (lim) return { status: "limit", note: lim, seconds: secs() };
  }
  const answer = await c.ev(ANSWER);
  if (st && (st.ni || st.folder)) return { status: "needs_input", seconds: secs(), answer, url: st.url, allow_note: allowNote, approved_by_person_at: approvedByPerson };
  const finished = st && st.n > before && done(st);
  return { status: finished ? "ok" : "timeout", seconds: secs(), answer, url: st?.url, approved_by_person_at: approvedByPerson, ...(st && !st.rows ? { note: "page markup changed: no transcript rows, finished by steady length only" } : {}) };
}

// The seat first (owner ruling 2026-11-27): say which account this is, and stop if it is not the one in the settings.
await goto("https://claude.ai/new"); await settle(c);
const acct = await accountLabel(c);
if (S.account_label && !acct.includes(S.account_label)) { console.log(`FATAL: this browser is signed in as "${acct}", and the settings expect an account whose label contains "${S.account_label}".`); c.close(); process.exit(2); }
console.log(`account: ${acct || "unknown"} | computer: ${S.device || "none set"} | release expected: ${S.release}`);

// One bar for a pass: every chain (a new chat and the same-chat steps after it) runs RUNS times,
// each time in a fresh chat. The version step runs once.
const RUNS = Number(S.runs || 3);
const latest = (id, k) => [...results].reverse().find(r => r.id === id && (r.run || 1) === k);
const chains = []; for (const s of steps) { if (!s.same_chat) chains.push([s]); else chains[chains.length - 1].push(s); }
const STOP = ["human_check", "limit", "no_composer", "signed_out", "device_not_connected", "not_sent"];
outer: for (const chain of chains) {
  const n = chain[0].version_probe ? 1 : RUNS;
  for (let k = 1; k <= n; k++) {
    let chainOk = true, prev = null;
    for (let i = 0; i < chain.length; i++) {
      const s = chain[i], prior = latest(s.id, k);
      if (prior && prior.status === "ok") { prev = prior; continue; }
      if (i > 0) {
        if (!chainOk || !prev || prev.status !== "ok" || !prev.url) {
          const row = { id: s.id, run: k, issue: s.issue, at: new Date().toISOString(), status: "skipped_chain_broken", note: `the chat from ${chain[i - 1].id} did not finish` };
          results.push(row); fs.writeFileSync(outFile, JSON.stringify(results, null, 1));
          console.log(s.id, `run ${k}`, row.status); chainOk = false; continue;
        }
        if ((await c.ev("location.href")) !== prev.url) { await goto(prev.url); await sleep(3000); }
      }
      let r;
      try { r = await ask(fillPrompt(s.prompt, S), s.timeout_s || 300, i > 0); } catch (e) { r = { status: "error", note: String(e) }; }
      const row = { id: s.id, run: k, issue: s.issue, at: new Date().toISOString(), ...r };
      results.push(row); fs.writeFileSync(outFile, JSON.stringify(results, null, 1));
      prev = row; chainOk = r.status === "ok";
      console.log(s.id, `run ${k} of ${n}`, r.status, r.seconds ?? "", (r.note || r.allow_note || "").slice(0, 120));
      if (STOP.includes(r.status)) { console.log("STOP:", r.status); break outer; }
      await sleep(2500);
    }
  }
}
c.close();
