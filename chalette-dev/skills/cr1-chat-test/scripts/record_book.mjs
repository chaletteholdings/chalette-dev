// Record the book check for one step's run, after reading the book's own record.
//   node record_book.mjs <results.json> <step id> <run number> pass|fail "<what the record shows>"
// The scorer counts a step that writes only when every run has a recorded pass (lib.mjs scoreStep).
// The note is kept in the private results file; it never goes to GitHub.
import fs from "node:fs";
const [file, id, run, verdict, note] = process.argv.slice(2);
if (!file || !id || !run || !["pass", "fail"].includes(verdict)) { console.log('usage: node record_book.mjs <results.json> <step id> <run> pass|fail "<note>"'); process.exit(2); }
const rows = JSON.parse(fs.readFileSync(file, "utf8"));
const row = [...rows].reverse().find(r => r.id === id && (r.run || 1) === Number(run));
if (!row) { console.log(`no result for ${id} run ${run}`); process.exit(1); }
row.book = { ok: verdict === "pass", note: note || "", at: new Date().toISOString() };
fs.writeFileSync(file, JSON.stringify(rows, null, 1));
console.log(`${id} run ${run}: book check ${verdict}`);
