// Find the starter chats: numbered chats a person opened in the Claude desktop app with the folder
// attached, the number as the only message (owner ruling 2026-11-30). Reads the test Chrome's
// claude.ai Recents, opens each chat, and maps number -> address. A chat with more than its number
// in it is already used.
//   node starters.mjs [--total 30] [--scan 80] [--fresh-set]
// --fresh-set only after the person pressed "I opened a fresh set" on the desk since the last scan.
// Writes the starters file named by starters_file in the chat-test settings. Reads only; it types
// nothing and clicks nothing in a chat.
import fs from "node:fs";
import path from "node:path";
import { loadSettings, connect, sleep } from "../../cr1-chat-test/scripts/lib.mjs";
import { classifyStarter } from "./seat_lib.mjs";

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const TOTAL = arg("--total", 30), SCAN = arg("--scan", 80);
const S = loadSettings();
if (!S.starters_file) { console.log("FATAL: set starters_file in the chat-test settings first."); process.exit(2); }
const c = await connect(S.port);
const goto = async url => { await c.send("Page.navigate", { url }); await sleep(3500); };

await goto("https://claude.ai/recents");
if (await c.ev(`/\\/login|\\/signup/.test(location.pathname)`)) { console.log("STOP: the test browser is signed out. Sign in by hand, then run this again."); c.close(); process.exit(2); }
// Recents loads more as it scrolls. Scroll until SCAN chats are listed or nothing new arrives.
let links = [], still = 0;
for (let k = 0; k < 20 && links.length < SCAN && still < 3; k++) {
  const now = JSON.parse(await c.ev(`JSON.stringify([...new Set([...document.querySelectorAll('a[href*="/chat/"]')].map(a=>a.href))])`) || "[]");
  still = now.length === links.length ? still + 1 : 0; links = now;
  await c.ev(`(()=>{const s=[...document.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+40&&getComputedStyle(e).overflowY!=='visible');const t=s.sort((a,b)=>b.scrollHeight-a.scrollHeight)[0]||document.scrollingElement;t.scrollTop=t.scrollHeight;})()`);
  await sleep(1500);
}
links = links.filter(u => u.startsWith("https://claude.ai/chat/")).slice(0, SCAN);
console.log(`looking through ${links.length} recent chats for starters 1 to ${TOTAL}`);

// Numbers already used stay used until the person opens a fresh set (--fresh-set): a starter the
// runner marked used but never typed into (signed out, a usage stop) looks fresh by its contents.
const old = !process.argv.includes("--fresh-set") && fs.existsSync(S.starters_file) ? JSON.parse(fs.readFileSync(S.starters_file, "utf8")) : null;
const chats = {}, used = new Set((old?.used || []).map(Number));
for (const url of links) {
  if (Object.keys(chats).length >= TOTAL && [...Array(TOTAL)].every((_, i) => chats[i + 1])) break;
  await goto(url);
  let texts = [];
  for (let k = 0; k < 6 && !texts.length; k++) { texts = JSON.parse(await c.ev(`JSON.stringify([...document.querySelectorAll('[data-testid="user-message"]')].map(e=>e.innerText))`) || "[]"); if (!texts.length) await sleep(1000); }
  const s = classifyStarter(texts, TOTAL);
  if (!s || chats[s.n]) continue;            // Recents lists newest first: the first chat seen for a number wins
  chats[s.n] = url;
  if (!s.fresh) used.add(s.n);
}
c.close();
const found = Object.keys(chats).map(Number).sort((a, b) => a - b);
const missing = [...Array(TOTAL)].map((_, i) => i + 1).filter(n => !chats[n]);
const out = { set_at: process.argv.includes("--fresh-set") || !old ? new Date().toISOString() : old.set_at, scanned_at: new Date().toISOString(), total: TOTAL, chats, used: [...used].sort((a, b) => a - b), missing };
fs.mkdirSync(path.dirname(S.starters_file), { recursive: true });
fs.writeFileSync(S.starters_file, JSON.stringify(out, null, 1));
console.log(`found ${found.length} of ${TOTAL}; already used ${out.used.length}; fresh ${found.length - out.used.length}` + (missing.length ? `; missing: ${missing.join(", ")}` : ""));
