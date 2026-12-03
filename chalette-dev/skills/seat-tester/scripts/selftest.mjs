// Self-test with no browser, no desk and no GitHub: how a ticket is sorted, what a sync changes,
// which chats are starter chats, the Hub's "(delete me)" rules, whose OK counts, and the usage line.
// Run: node selftest.mjs  (tests/ runs it too). The Hub press finder was checked in a browser on a
// made-up page (CHANGELOG v0.13.0); it needs a page, so it is not run here.
import assert from "node:assert/strict";
import { howFrom, ticketDoc, planSync, stillExpected, classifyStarter, rowAllowsPress, addAllowed, approvalsFile, overUsage, findPressTarget, pressNeedsOk, pressForbidden, hubKeyOk } from "./seat_lib.mjs";

let n = 0; const t = (name, f) => { f(); n++; console.log("ok", name); };

t("how: a label wins over the route map", () => assert.equal(howFrom(["test: chat"], { route: "SYNTHETIC" }), "chat"));
t("how: a person label is never run", () => assert.equal(howFrom(["test: person", "test: chat"]), "person"));
t("how: his own feedback is never run", () => assert.equal(howFrom(["owner feedback", "test: chat"]), "person"));
t("how: chat and page together", () => assert.equal(howFrom(["test: chat", "test: page"]), "both"));
t("how: Hub routes are page tests", () => { assert.equal(howFrom([], { route: "HUB_PRESS" }), "page"); assert.equal(howFrom([], { route: "HUB_READ" }), "page"); });
t("how: a made-up book is not a live-book test", () => assert.equal(howFrom([], { route: "SYNTHETIC" }), "madeup"));
t("how: nothing known is unsorted", () => assert.equal(howFrom([], null), "unsorted"));

const issue = (n, labels = ["needs UAT"], title = "Sample ticket " + n) => ({ number: n, title, url: "https://github.com/sample/repo/issues/" + n, labels: labels.map(name => ({ name })), updatedAt: "2026-11-30T10:00:00Z" });
t("doc: critical and blocked come from labels", () => { const d = ticketDoc(issue(5, ["needs UAT", "critical", "blocked"])); assert.equal(d.critical, true); assert.equal(d.status, "blocked"); });
t("doc: a long title is cut", () => assert.equal(ticketDoc(issue(6, [], "x".repeat(500))).title.length, 200));

t("sync: a new ticket is created", () => { const p = planSync([issue(1)], {}, {}, {}); assert.equal(p.creates.length, 1); assert.equal(p.updates.length, 0); });
t("sync: an unchanged ticket is left alone", () => { const d = ticketDoc(issue(1)); assert.deepEqual(planSync([issue(1)], { 1: d }, {}, {}), { creates: [], updates: [] }); });
t("sync: a new title is an update", () => { const d = ticketDoc(issue(1)); const p = planSync([issue(1, ["needs UAT"], "Renamed")], { 1: d }, {}, {}); assert.equal(p.updates[0].fields.title, "Renamed"); });
t("sync: a tester's verdict is never overwritten", () => { const d = { ...ticketDoc(issue(1)), status: "review" }; assert.equal(planSync([issue(1, ["needs UAT", "blocked"])], { 1: d }, {}, {}).updates.length, 0); });
t("sync: a person's sorting is kept when labels say nothing", () => { const d = { ...ticketDoc(issue(1)), how: "chat" }; assert.equal(planSync([issue(1)], { 1: d }, {}, {}).updates.length, 0); });
t("sync: a ticket closed on GitHub leaves the list", () => { const p = planSync([], { 7: ticketDoc(issue(7)) }, { 7: { state: "CLOSED" } }, {}); assert.equal(p.updates[0].fields.status, "gone"); });
t("sync: a ticket already gone is not touched again", () => assert.equal(planSync([], { 7: { ...ticketDoc(issue(7)), status: "gone" } }, { 7: { state: "CLOSED" } }, {}).updates.length, 0));

t("starter: the number alone is a fresh starter", () => assert.deepEqual(classifyStarter(["7"], 30), { n: 7, fresh: true }));
t("starter: spaces around the number are fine", () => assert.deepEqual(classifyStarter([" 12\n"], 30), { n: 12, fresh: true }));
t("starter: a chat with more in it is used", () => assert.deepEqual(classifyStarter(["7", "who is Elena"], 30), { n: 7, fresh: false }));
t("starter: anything else is not a starter", () => ["hi", "7 please", "0", "31", "", "1.5"].forEach(x => assert.equal(classifyStarter([x], 30), null, x)));
t("starter: a chat with no message is not a starter", () => assert.equal(classifyStarter([], 30), null));

t("hub: presses only on test items", () => { assert.equal(rowAllowsPress("Order paper (delete me)"), true); assert.equal(rowAllowsPress("Call the bank"), false); assert.equal(rowAllowsPress(""), false); });
t("hub: test items must carry the marker", () => { assert.equal(addAllowed("Sample task (delete me)"), true); assert.equal(addAllowed("Sample task"), false); });
t("hub: the press finder refuses a real item before it reads the page", () => assert.equal(findPressTarget(null, "Call the bank", "Done").why, "ITEM_NOT_A_TEST_ITEM"));
t("hub: the press finder survives being sent to the page as text", () => { const f = eval("(" + findPressTarget.toString() + ")"); assert.equal(f(null, "x", "Done").ok, false); });

const A = (key, state, by, run = "r1") => ({ run, key, state, decidedBy: by });
t("ok: only the run owner's decision counts", () => assert.deepEqual(approvalsFile([A("12:s1:1:aa", "approved", "u_owner"), A("12:s2:1:bb", "approved", "u_other")], "r1", "u_owner"), { approved: ["12:s1:1:aa"], skipped: [] }));
t("ok: skips are carried", () => assert.deepEqual(approvalsFile([A("12:s1:1:aa", "skipped", "u_owner")], "r1", "u_owner"), { approved: [], skipped: ["12:s1:1:aa"] }));
t("ok: another run's decisions are ignored", () => assert.deepEqual(approvalsFile([A("12:s1:1:aa", "approved", "u_owner", "r2")], "r1", "u_owner"), { approved: [], skipped: [] }));
t("ok: a waiting one is neither", () => assert.deepEqual(approvalsFile([A("12:s1:1:aa", "waiting", null)], "r1", "u_owner"), { approved: [], skipped: [] }));
t("ok: without a known owner nothing counts", () => assert.deepEqual(approvalsFile([A("12:s1:1:aa", "approved", null)], "r1", null), { approved: [], skipped: [] }));
t("hub: buttons that can send need an OK", () => ["Send", "Chase", "Reply", "Draft reply", "Apply", "Forward", "Invite"].forEach(x => assert.equal(pressNeedsOk(x), true, x)));
t("hub: plain buttons need none", () => ["Done", "Snooze", "Bring back", "Set a date", "Not a promise"].forEach(x => assert.equal(pressNeedsOk(x), false, x)));
t("hub: permission buttons are never pressed", () => ["Allow", "Schedule", "Connect", "Sign in"].forEach(x => assert.equal(pressForbidden(x), true, x)));
t("sync: a route map never turns a person's sorting back into a live test", () => { const d = { ...ticketDoc(issue(1)), how: "madeup" }; assert.equal(planSync([issue(1)], { 1: d }, {}, { 1: { route: "CHAT_WRITE" } }).updates.length, 0); });
t("sync: a label does change it", () => { const d = { ...ticketDoc(issue(1)), how: "madeup" }; assert.equal(planSync([issue(1, ["needs UAT", "test: page"])], { 1: d }, {}, {}).updates[0].fields.how, "page"); });
t("sync: a ticket being tested is never marked gone", () => assert.equal(planSync([], { 7: { ...ticketDoc(issue(7)), status: "testing" } }, { 7: { state: "CLOSED" } }, {}).updates.length, 0));
t("sync: a change applies only if the ticket is as it was planned from", () => { const d = ticketDoc(issue(1)); const u = planSync([issue(1, ["needs UAT"], "Renamed")], { 1: d }, {}, {}).updates[0];
  assert.equal(stillExpected(d, u.expect), true); assert.equal(stillExpected({ ...d, status: "testing" }, u.expect), false); assert.equal(stillExpected({ ...d, title: "Someone else's edit" }, u.expect), false); });

// A small stand-in for a page, enough for the press finder: tags, text, buttons, parents.
class N {
  constructor(tag, text = "", kids = [], attrs = {}) { this.tagName = tag.toUpperCase(); this.text = text; this.kids = kids; this.attrs = attrs; this.parentElement = null; kids.forEach(k => k.parentElement = this); }
  get children() { return this.kids; }
  get innerText() { return [this.text, ...this.kids.map(k => k.innerText)].filter(Boolean).join("\n"); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  all() { return this.kids.flatMap(k => [k, ...k.all()]); }
  querySelectorAll(sel) { const a = this.all(); if (sel === "button") return a.filter(x => x.tagName === "BUTTON"); if (sel === "body *") return (this.tagName === "BODY" ? this : this.kids.find(k => k.tagName === "BODY")).all(); return []; }
  contains(x) { for (let y = x; y; y = y.parentElement) if (y === this) return true; return false; }
}
const li = (text, ...btns) => new N("li", "", [new N("span", text), ...btns.map(b => new N("button", b))]);
const page = (...items) => new N("html", "", [new N("body", "", [new N("ul", "", items)])]);
t("press: the test item's own button is found", () => { const r = findPressTarget(page(li("Call the bank", "Done"), li("Order paper (delete me)", "Done")), "Order paper (delete me)", "Done"); assert.equal(r.ok, true); assert.ok(r.item.includes("Order paper")); });
t("press: a real item's button is never reached from a test item without one", () => { const r = findPressTarget(page(li("Order paper (delete me)"), li("Call the bank", "Snooze")), "Order paper (delete me)", "Snooze"); assert.equal(r.ok, false); });
t("press: a real item is refused", () => assert.equal(findPressTarget(page(li("Call the bank", "Done")), "Call the bank", "Done").ok, false));
t("press: two test items in one box are refused", () => assert.equal(findPressTarget(page(new N("li", "", [new N("p", "One (delete me)"), new N("p", "Two (delete me)"), new N("button", "Done")])), "One (delete me)", "Done").ok, false));
t("press: a real item's title in the same box stops the press", () => assert.equal(findPressTarget(page(new N("li", "", [new N("span", "Order paper (delete me)"), new N("span", "Call the bank"), new N("button", "Snooze")])), "Order paper (delete me)", "Snooze").ok, false));
t("press: short labels beside the item are fine", () => assert.equal(findPressTarget(page(new N("li", "", [new N("span", "Order paper (delete me)"), new N("span", "Overdue"), new N("button", "Done")])), "Order paper (delete me)", "Done").ok, true));
t("hub: a Hub send's OK key has its own shape", () => { assert.equal(hubKeyOk("1463:s3:2:hub"), true); assert.equal(hubKeyOk("1463:s3:2:a1b2c3d4e5"), false); assert.equal(hubKeyOk(""), false); });
t("press: an item not on the page is refused", () => assert.equal(findPressTarget(page(li("Order paper (delete me)", "Done")), "Other (delete me)", "Done").why, "ITEM_NOT_FOUND"));

t("usage: 85% stops", () => { assert.equal(overUsage(85), true); assert.equal(overUsage(84), false); assert.equal(overUsage(-1), false); assert.equal(overUsage(null), false); });

console.log(`\n${n} checks passed`);
