// After a run: open each chat, expand every collapsed activity group in Claude's replies, and save
// the text as row.activity (shows which skill, from which plugin, answered).
//   node activity.mjs <results.json>
// Never while a run is using the same tab.
import fs from "node:fs";
import { loadSettings, connect, sleep } from "./lib.mjs";

const S = loadSettings();
const [outFile] = process.argv.slice(2);
if (!outFile) { console.log("usage: node activity.mjs <results.json>"); process.exit(2); }
const rows = JSON.parse(fs.readFileSync(outFile, "utf8"));
const c = await connect(S.port);

// A JS .click() does not open these; a real mouse click does. Skip anything inside an iframe
// (artifacts, widgets). Expand every group, not only the first: a reply with several groups
// keeps its skill-load line in a later one (slip found 2026-11-21).
const FIND = `(()=>{for(const blk of document.querySelectorAll('[data-is-streaming]')){
  const b=[...blk.querySelectorAll('button[aria-expanded="false"]')].find(x=>!x.closest('iframe,[role=dialog]')&&!x.dataset.crSeen);
  if(b){b.dataset.crSeen='1';b.scrollIntoView({block:'center'});const q=b.getBoundingClientRect();return JSON.stringify([q.x+q.width/2,q.y+q.height/2])}}
  return 'null'})()`;
const READ = `(()=>[...document.querySelectorAll('[data-is-streaming]')].map(e=>e.innerText).join('\\n=====\\n'))()`;

const seen = new Map();
for (const r of rows) {
  if (!r.url || r.activity) continue;
  if (!seen.has(r.url)) {
    await c.send("Page.navigate", { url: r.url }); await sleep(5000);
    for (let k = 0; k < 60; k++) {
      const pt = JSON.parse(await c.ev(FIND) || "null");
      if (!pt) break;
      await c.clickAt(pt[0], pt[1]); await sleep(1000);
    }
    await sleep(1200);
    seen.set(r.url, await c.ev(READ));
  }
  r.activity = seen.get(r.url);
  fs.writeFileSync(outFile, JSON.stringify(rows, null, 1));
  console.log(r.id, (r.activity || "").length, "chars of activity");
}
c.close();
