// Drive the owner's Hub page in the test Chrome, for tickets tested on the page.
//   node hub.mjs open                      open the Hub (hub_url in the seat-tester settings)
//   node hub.mjs read [today|inbox|week|people|work|record]   print what a tab shows
//   node hub.mjs add "<text with (delete me)>"                 add a test item in Today's Focus view
//   node hub.mjs press "<button label>" --row "<item text>" [--ok-key <key>]   press a button on one test item
// Rules it enforces itself (owner ruling 2026-11-30): it only adds items named "(delete me)", and it
// presses a button only inside an item whose own text says "(delete me)". It reads the page fresh
// right before every press, because the Hub moves as it loads. It never presses anything that asks
// for a permission. Judge a press by the book's own record two to three minutes later, not by the page.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadSettings, sleep } from "../../cr1-chat-test/scripts/lib.mjs";
import { rowAllowsPress, addAllowed, findPressTarget, pressNeedsOk, pressForbidden, hubKeyOk } from "./seat_lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SEAT = process.env.SEAT_TESTER_SETTINGS || path.resolve(HERE, "..", "..", "..", "config", "seat-tester.local.json");
const seat = fs.existsSync(SEAT) ? JSON.parse(fs.readFileSync(SEAT, "utf8")) : {};
const S = loadSettings();
const [cmd, ...rest] = process.argv.slice(2);
const flag = k => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : null; };

async function attach(pred) {
  const targets = await (await fetch(`http://127.0.0.1:${S.port}/json`)).json();
  const t = targets.find(pred);
  if (!t) return null;
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pending.has(i)) { console.log("FROZEN: no reply to " + method); process.exit(3); } }, 45000); });
  const ev = async expr => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? null; };
  return { send, ev, close: () => ws.close() };
}
// The Hub's own frame: the one page frame that shows the Hub's Today tab. Any other artifact open in
// the test Chrome (the testing desk, say) is never driven. Two Hubs open: stop.
async function hubFrame() {
  const targets = (await (await fetch(`http://127.0.0.1:${S.port}/json`)).json()).filter(t => /claudeusercontent\.com/.test(t.url) && t.type !== "page");
  const hubs = [];
  for (const t of targets) { const f = await attach(x => x.id === t.id); if (!f) continue; if (await f.ev(`!!document.querySelector('[data-tab="today"]')`)) hubs.push(f); else f.close(); }
  if (hubs.length > 1) { hubs.forEach(h => h.close()); console.log("STOP: more than one Hub is open in the test Chrome. Close the others."); process.exit(2); }
  return hubs[0] || null;
}
const mainTab = () => attach(t => t.type === "page" && t.url.includes("claude.ai"));

if (cmd === "open") {
  if (!seat.hub_url || !String(seat.hub_url).startsWith("https://claude.ai/")) { console.log("FATAL: set hub_url (the Hub page's claude.ai address) in the seat-tester settings."); process.exit(2); }
  const m = await mainTab(); if (!m) { console.log("FATAL: no claude.ai tab on the DevTools port"); process.exit(2); }
  await m.send("Page.navigate", { url: seat.hub_url }); m.close();
  for (let k = 0; k < 20; k++) { await sleep(1500); const f = await hubFrame(); if (f) { f.close(); console.log("Hub open"); process.exit(0); } }
  console.log("STOP: the Hub page did not show its tabs within 30 seconds"); process.exit(1);
}

const f = await hubFrame();
if (!f) { console.log("STOP: the Hub is not open in the test Chrome. Run: node hub.mjs open"); process.exit(2); }
const clickTab = async tab => { if (!tab) return; await f.ev(`(()=>{const b=document.querySelector('[data-tab=${JSON.stringify(tab)}]');if(b)b.click();return !!b})()`); await sleep(1500); };

if (cmd === "read") {
  await clickTab(rest[0]);
  console.log(await f.ev(`(document.querySelector('main')||document.body).innerText`));
} else if (cmd === "add") {
  const text = rest[0];
  if (!addAllowed(text)) { console.log('REFUSED: a test item must be named "(delete me)"'); process.exit(2); }
  await clickTab("today");
  if (!await f.ev(`!!document.querySelector('#fxAddText')`)) { await f.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/^Focus\\b/.test(x.innerText.trim()));if(b)b.click()})()`); await sleep(1500); }
  const r = await f.ev(`(()=>{const i=document.querySelector('#fxAddText');if(!i)return 'NO_ADD_BOX';
    const set=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i),'value').set;set.call(i,${JSON.stringify(text)});i.dispatchEvent(new Event('input',{bubbles:true}));
    const form=i.closest('form');const b=(form&&form.querySelector('button[type=submit]'))||[...(i.parentElement?.querySelectorAll('button')||[])].find(x=>/add/i.test(x.innerText+x.getAttribute('aria-label')));
    if(b){b.click();return 'ADDED_BY_BUTTON'} if(form){form.requestSubmit();return 'ADDED_BY_FORM'}
    i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));return 'ADDED_BY_ENTER'})()`);
  console.log(r);
} else if (cmd === "press") {
  const label = rest[0], rowText = flag("--row");
  if (!label || !rowText) { console.log('usage: node hub.mjs press "<button label>" --row "<item text>"'); process.exit(2); }
  if (!rowAllowsPress(rowText)) { console.log('REFUSED: presses are only for items named "(delete me)"'); process.exit(2); }
  if (pressForbidden(label)) { console.log("REFUSED: that button asks for or grants a permission; a person presses those"); process.exit(2); }
  // A button that can send or approve is an outbound step (owner ruling 2026-11-30): it needs its own
  // OK from the desk (--ok-key, approved in the CR1_APPROVALS file), and it is pressed at most once.
  let attemptsFile = null, okKey = flag("--ok-key");
  if (pressNeedsOk(label)) {
    const af = process.env.CR1_APPROVALS, ok = af && fs.existsSync(af) ? JSON.parse(fs.readFileSync(af, "utf8")) : {};
    if (okKey && !hubKeyOk(okKey)) { console.log("REFUSED: a Hub send's OK key has the shape <ticket>:<step id>:<run>:hub"); process.exit(2); }
    if (!okKey || !(ok.approved || []).includes(okKey) || (ok.skipped || []).includes(okKey)) { console.log(`WAITING_OK: "${label}" can send; it needs its own OK on the desk. Ask with key ${okKey || "<give --ok-key>"}.`); process.exit(4); }
    attemptsFile = af + ".hub_attempts.json";
    const tried = fs.existsSync(attemptsFile) ? JSON.parse(fs.readFileSync(attemptsFile, "utf8")) : [];
    if (tried.includes(okKey)) { console.log("NOT PRESSED: this send was pressed once already; it is never pressed again without a person looking"); process.exit(1); }
    fs.writeFileSync(attemptsFile, JSON.stringify([...tried, okKey]));
  }
  await sleep(800);   // read fresh: the smallest element holding the item's text and the button, found now, not from an earlier read
  const r = await f.ev(`(()=>{const findPressTarget=${findPressTarget.toString()};
    const x=findPressTarget(document,${JSON.stringify(rowText)},${JSON.stringify(label)});
    if(!x.ok) return JSON.stringify({ok:false,why:x.why});
    x.button.click();return JSON.stringify({ok:true,pressed:x.button.innerText.trim()||x.button.getAttribute('aria-label'),item:x.item})})()`);
  const out = JSON.parse(r);
  console.log(out.ok ? `PRESSED "${out.pressed}" on: ${out.item}` : "NOT PRESSED: " + out.why);
  if (!out.ok) process.exitCode = 1;
} else {
  console.log('usage: node hub.mjs open | read [tab] | add "<text>" | press "<label>" --row "<item text>"'); process.exitCode = 2;
}
f.close();
