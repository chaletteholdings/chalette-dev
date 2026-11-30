// Plan a sync of the testing desk's ticket list with GitHub.
//   node desk_sync.mjs <desk dump dir> <out dir> [routes.json]
// <desk dump dir> is where ArtifactData saved the desk's tickets (list tickets with out_dir); it
// holds tickets/<n>.json. This reads GitHub (open issues labelled needs UAT, and the state of any
// desk ticket that left that list), then writes:
//   <out>/creates/<n>.json and <out>/create_batch_<k>.json   new tickets, in ArtifactData batch shape
//   <out>/updates.json                                       [{n, fields}] changes to existing tickets
// It writes nothing to the desk itself: Claude applies the batches and updates with ArtifactData.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { planSync } from "./seat_lib.mjs";

const [dumpDir, outDir, routesFile] = process.argv.slice(2);
if (!dumpDir || !outDir) { console.log("usage: node desk_sync.mjs <desk dump dir> <out dir> [routes.json]"); process.exit(2); }
const REPO = process.env.CR1_REPO || "chaletteholdings/cr1";
const gh = args => JSON.parse(execFileSync("gh", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 32 << 20 }));

const desk = {};
const tdir = path.join(dumpDir, "tickets");
if (fs.existsSync(tdir)) for (const f of fs.readdirSync(tdir).filter(f => f.endsWith(".json"))) {
  const j = JSON.parse(fs.readFileSync(path.join(tdir, f), "utf8"));
  const d = j && typeof j.data === "object" ? j.data : j;
  desk[String(d.n ?? path.basename(f, ".json"))] = d;
}
const issues = gh(["issue", "list", "-R", REPO, "--label", "needs UAT", "--state", "open", "--limit", "500", "--json", "number,title,labels,url,updatedAt"]);
const listed = new Set(issues.map(i => String(i.number)));
const gone = {};
for (const n of Object.keys(desk).filter(n => !listed.has(n) && !["gone", "passed"].includes(desk[n].status))) {
  try { gone[n] = gh(["issue", "view", n, "-R", REPO, "--json", "state"]); } catch { gone[n] = { state: "unknown" }; }
}
let routes = {};
if (routesFile && fs.existsSync(routesFile)) for (const r of JSON.parse(fs.readFileSync(routesFile, "utf8"))) routes[r.number] = r;

const { creates, updates } = planSync(issues, desk, gone, routes);
fs.mkdirSync(path.join(outDir, "creates"), { recursive: true });
const writes = creates.map(d => { const p = path.resolve(outDir, "creates", d.n + ".json"); fs.writeFileSync(p, JSON.stringify(d)); return { op: "set", collection: "tickets", doc_id: String(d.n), file_path: p }; });
for (let k = 0; k * 50 < writes.length; k++) fs.writeFileSync(path.join(outDir, `create_batch_${k + 1}.json`), JSON.stringify(writes.slice(k * 50, k * 50 + 50)));
fs.writeFileSync(path.join(outDir, "updates.json"), JSON.stringify(updates, null, 1));
console.log(`GitHub lists ${issues.length} waiting on a test; the desk has ${Object.keys(desk).length}. New: ${creates.length} (in ${Math.ceil(writes.length / 50)} batch files). Changed: ${updates.length}.`);
