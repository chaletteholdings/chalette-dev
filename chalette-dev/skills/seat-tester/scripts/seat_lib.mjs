// Pure pieces of the seat tester, checked by selftest.mjs with no browser, no desk and no GitHub.

// How a ticket is tested, from its labels first, then from a route map row if one was made.
//   chat: a typed prompt in a chat · page: the Hub page · person: judged by a person · madeup: needs
//   a made-up book (not run on a live book) · other: another seat or a later day · unsorted
const ROUTE_HOW = { CHAT_WRITE: "chat", CHAT_READONLY_PARTIAL: "chat", CHAT_READ: "chat", HUB_PRESS: "page", HUB_READ: "page", SYNTHETIC: "madeup", OTHER_SEAT: "other" };
export function howFrom(labels, route) {
  const L = (labels || []).map(x => String(x).toLowerCase());
  // Matthew's own feedback is always his to judge (owner ruling 2026-12-02), whatever its test label.
  if (L.includes("test: person") || L.includes("programme") || L.includes("owner feedback")) return "person";
  const chat = L.includes("test: chat"), page = L.includes("test: page");
  if (chat && page) return "both";
  if (chat) return "chat";
  if (page) return "page";
  return ROUTE_HOW[route?.route] || "unsorted";
}

// One ticket document for the desk, from a GitHub issue. Only plain fields; titles are cut short.
export function ticketDoc(issue, route) {
  const labels = (issue.labels || []).map(l => typeof l === "string" ? l : l.name);
  const L = labels.map(x => x.toLowerCase());
  const d = { n: issue.number, title: String(issue.title || "").slice(0, 200), url: issue.url || issue.html_url || "",
    critical: L.includes("critical"), how: howFrom(labels, route),
    status: L.includes("blocked") || L.includes("uat-blocked") ? "blocked" : "waiting",
    updated: issue.updatedAt || issue.updated_at || "", source: "GitHub, needs UAT" };
  if (route?.acceptance_summary) d.accept = String(route.acceptance_summary).slice(0, 600);
  if (route?.why) d.why = String(route.why).slice(0, 400);
  return d;
}

// The values a planned change was based on. Before applying it, the tester reads the ticket again and
// applies the change only if these still hold, so a stale plan never overwrites a newer write.
function expectOf(have, fields) { const e = {}; for (const k of Object.keys(fields)) e[k] = have[k] ?? null; e.status = have.status ?? null; return e; }
export function stillExpected(current, expect) { return Object.entries(expect || {}).every(([k, v]) => (current?.[k] ?? null) === v); }

// What a sync changes on the desk. issues: open needs-UAT issues; desk: { n: current doc };
// gone: { n: { state } } for desk tickets no longer on that list; routes: { n: route row }.
// The tester owns status while it is testing or has a verdict; a sync never overwrites those.
const TESTER_STATUS = new Set(["testing", "passed", "review", "failed"]);
export function planSync(issues, desk, gone, routes) {
  const creates = [], updates = [];
  const listed = new Set();
  for (const i of issues) {
    listed.add(String(i.number));
    const want = ticketDoc(i, routes?.[i.number]), have = desk[String(i.number)];
    if (!have) { creates.push(want); continue; }
    const fields = {};
    for (const k of ["title", "url", "critical"]) if (have[k] !== want[k]) fields[k] = want[k];
    // How it is tested changes on a sync only when GitHub's labels say so; the route map sorts new
    // tickets only, so a person's sorting (made-up book, a person) is never turned back into a live test.
    const byLabel = howFrom((i.labels || []).map(l => typeof l === "string" ? l : l.name), null);
    if (byLabel !== "unsorted" && have.how !== byLabel) fields.how = byLabel;
    if (!TESTER_STATUS.has(have.status) && have.status !== want.status) fields.status = want.status;
    if (Object.keys(fields).length) updates.push({ n: i.number, fields: { ...fields, updated: want.updated }, expect: expectOf(have, fields) });
  }
  for (const [n, have] of Object.entries(desk)) {
    if (listed.has(n) || have.status === "gone" || have.status === "passed") continue;
    const g = gone?.[n];
    if (TESTER_STATUS.has(have.status) && have.status === "testing") continue;   // a run is on it: leave it to the run
    const exp = { status: have.status ?? null };
    if (g && g.state && g.state.toLowerCase() === "closed") updates.push({ n: Number(n), fields: { status: "gone", note: "closed on GitHub" }, expect: exp });
    else if (g) updates.push({ n: Number(n), fields: { status: "gone", note: "no longer waiting on a test" }, expect: exp });
  }
  return { creates, updates };
}

// A starter chat: the first message is only its number, 1 to total. Fresh while that is the only
// message in it. Returns { n, fresh } or null for any other chat.
export function classifyStarter(userTexts, total) {
  const first = String((userTexts || [])[0] || "").trim();
  if (!/^\d{1,2}$/.test(first)) return null;
  const n = Number(first);
  if (n < 1 || n > total) return null;
  return { n, fresh: userTexts.length === 1 };
}

// Hub presses: only on an item the test made itself, named "(delete me)" (owner ruling 2026-11-30).
export function rowAllowsPress(rowText) {
  return /\(delete me\)/i.test(String(rowText || ""));
}
// Text typed into the Hub by a test must carry the marker, so it can be found and removed.
export function addAllowed(text) {
  return /\(delete me\)/i.test(String(text || ""));
}

// The OK file run.mjs reads, from the desk's approvals for one run. Only the run owner's decision
// counts (owner ruling 2026-11-30: the person whose account the run is on approves).
export function approvalsFile(docs, runId, owner) {
  const out = { approved: [], skipped: [] };
  for (const a of docs || []) {
    if (a.run !== runId || !a.key || !owner || a.decidedBy !== owner) continue;
    if (a.state === "approved") out.approved.push(a.key);
    else if (a.state === "skipped") out.skipped.push(a.key);
  }
  return out;
}

// Hub buttons that can send or approve something. A press on one is an outbound step: it needs its
// own OK on the desk first. Permission buttons are never pressed at all.
export function pressNeedsOk(label) {
  return /\b(send|reply|chase|nudge|draft|apply|forward|invite|e-?mail|share|post|accept|decline|confirm|approve|book)\b/i.test(String(label || ""));
}
// The key a Hub send's OK carries: <ticket>:<step id>:<run>:hub. A chat send's key never fits it.
export function hubKeyOk(key) {
  return /^\d+(\+\d+)*:[\w.-]+:\d+:hub$/.test(String(key || ""));
}
export function pressForbidden(label) {
  return /\b(allow|schedule|grant|authori[sz]e|connect|sign in|log in|delete (my|all)|permanently)\b/i.test(String(label || ""));
}

// Stop before the next ticket once weekly usage reaches the line (owner ruling 2026-11-30: 85%).
export function overUsage(pct, line = 85) {
  return typeof pct === "number" && pct >= 0 && pct >= line;
}

// Which button a Hub press may click, found on the live page (sent to the page by toString, so it
// uses nothing from outside). The item is the nearest box around the item's own text that holds the
// button; it must hold exactly one such button, one "(delete me)", and little else, or a real item
// could be pressed. Returns { ok, why } and, when ok, the button.
export function findPressTarget(doc, want, label) {
  const lab = String(label).toLowerCase();
  const isBtn = b => ((b.innerText || "").trim() + " " + (b.getAttribute("aria-label") || "")).toLowerCase().includes(lab);
  const marker = new RegExp("\\(delete me\\)", "i"), markerAll = new RegExp("\\(delete me\\)", "gi");
  if (!marker.test(want)) return { ok: false, why: "ITEM_NOT_A_TEST_ITEM" };
  const texts = [...doc.querySelectorAll("body *")].filter(e => !/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|TEXTAREA|INPUT)$/.test(e.tagName) && e.children.length < 4 && e.innerText && e.innerText.includes(want)).sort((a, b) => a.innerText.length - b.innerText.length);
  if (!texts.length) return { ok: false, why: "ITEM_NOT_FOUND" };
  let row = texts[0];
  while (row && ![...row.querySelectorAll("button")].some(isBtn)) row = row.parentElement;
  if (!row) return { ok: false, why: "NO_SUCH_BUTTON_ON_THE_ITEM" };
  const btns = [...row.querySelectorAll("button")].filter(isBtn);
  if (btns.length !== 1) return { ok: false, why: "MORE_THAN_ONE_ITEM_MATCHED" };
  if ((row.innerText.match(markerAll) || []).length !== 1) return { ok: false, why: "MORE_THAN_ONE_ITEM_MATCHED" };
  if (row.innerText.split(want).join("").length > 200) return { ok: false, why: "THE_BOX_HOLDS_MORE_THAN_ONE_ITEM" };
  // The button's own item: the nearest box above the button that holds any text besides buttons.
  // It must be the box that holds the test item's text, or the button belongs to another item.
  const plain = e => { let s = e.innerText || ""; for (const b of e.querySelectorAll("button")) s = s.split(b.innerText || "").join(""); return s.trim(); };
  let own = btns[0].parentElement;
  while (own && !plain(own)) own = own.parentElement;
  if (!own || !own.contains(texts[0])) return { ok: false, why: "THE_BUTTON_BELONGS_TO_ANOTHER_ITEM" };
  // And that item holds nothing that could be another item: besides the test item's text and its
  // buttons, only date and state labels ("Today", "Overdue", "Fri 3pm"). Anything else stops the
  // press, so an unknown layout fails safe instead of reaching a real item.
  const LABEL = new RegExp("^(today|tomorrow|yesterday|overdue|new|waiting|done|open|due\\b.*|(mon|tue|wed|thu|fri|sat|sun)[a-z]*\\b.{0,12}|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.? ?\\d{0,2}|\\d{1,2}(:\\d{2})? ?(am|pm)?|\\d+ ?(d|h|m|days?|hours?|mins?|minutes?)( ago)?|[\u00b7\u2022|-])$", "i");
  const rest = plain(own).split(want).join("\n").split("\n").map(s => s.trim()).filter(Boolean);
  if (rest.some(s => !LABEL.test(s))) return { ok: false, why: "THE_ITEM_HOLDS_OTHER_TEXT" };
  return { ok: true, button: btns[0], item: row.innerText.slice(0, 120) };
}
