// Self-test with no browser and no GitHub: the folder check, prompt filling, test-set checks,
// step scoring and the issue roll-up, on made-up data. Run: node selftest.mjs  (tests/ runs it too)
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { folderDecision, fillPrompt, validateSteps, scoreStep, scoreRuns, rollUp, skillsIn, mayGoOut, isBareConfirm, approvalKey, outboundGate, nextStarter } from "./lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const S = { allow_folder: "C:\\Users\\sample\\Test Brains\\Juniper", folder_label: "Juniper", computer_label: "my test computer", expect_plugin: "command-room", release: "9.9.9" };
let n = 0; const t = (name, f) => { f(); n++; console.log("ok", name); };

t("folder: exact Windows path is allowed", () => assert.equal(folderDecision("Claude wants to use a folder on your computer\n– C:\\Users\\sample\\Test Brains\\Juniper\nAllow", S.allow_folder).ok, true));
t("folder: forward slashes and case are the same folder", () => assert.equal(folderDecision("x\nc:/users/sample/test brains/juniper/\n", S.allow_folder).ok, true));
t("folder: the home shorthand is the same folder", () => assert.equal(folderDecision("x\n~/Test Brains/Juniper\n", S.allow_folder).ok, true));
t("folder: a parent folder is refused", () => assert.equal(folderDecision("x\nC:\\Users\\sample\\Test Brains\n", S.allow_folder).why, "OTHER_FOLDER"));
t("folder: a second folder beside it is refused", () => assert.equal(folderDecision("x\nC:\\Users\\sample\\Test Brains\\Juniper\nC:\\Users\\sample\\Documents\n", S.allow_folder).why, "OTHER_FOLDER"));
t("folder: a request naming nothing is refused", () => assert.equal(folderDecision("Claude wants to use a folder\nAllow", S.allow_folder).why, "NO_FOLDER_NAMED"));
t("folder: the function survives being sent to the page as text", () => { const f = eval("(" + folderDecision.toString() + ")"); assert.equal(f("x\n~/Test Brains/Juniper\n", S.allow_folder).ok, true); });

const MAC = "/Users/sample/Test Brains/Juniper";
t("folder: a Mac path is allowed", () => assert.equal(folderDecision("Claude wants to use a folder on your computer\n/Users/sample/Test Brains/Juniper\nAllow", MAC).ok, true));
t("folder: the home shorthand works on a Mac", () => assert.equal(folderDecision("x\n~/Test Brains/Juniper\n", MAC).ok, true));
t("folder: a Mac parent folder is refused", () => assert.equal(folderDecision("x\n/Users/sample\n", MAC).why, "OTHER_FOLDER"));
t("prompt: placeholders are filled", () => assert.equal(fillPrompt("{folder_label} on {computer}: {folder}.", S), "Juniper on my test computer: C:\\Users\\sample\\Test Brains\\Juniper."));

const sample = JSON.parse(fs.readFileSync(path.join(HERE, "..", "samples", "sample_set.json"), "utf8"));
t("test set: the shipped sample is valid", () => assert.deepEqual(validateSteps(sample), []));
t("test set: a real path in a prompt is refused", () => assert.ok(validateSteps([sample[0], { ...sample[1], prompt: "Work in C:\\Users\\sample\\x. hi" }]).some(p => /real path/.test(p))));
t("test set: the version step must come first", () => assert.ok(validateSteps(sample.slice(1)).some(p => /version step/.test(p))));
t("test set: a chat cannot open on a same-chat step", () => assert.ok(validateSteps([{ ...sample[0], same_chat: true }]).some(p => /first step/.test(p))));
t("test set: a new chat must name the folder", () => assert.ok(validateSteps([{ ...sample[0], prompt: "which version" }]).some(p => /name the folder/.test(p))));
t("test set: inside a project the folder line is not required", () => assert.deepEqual(validateSteps([{ ...sample[0], prompt: "which version" }], { project_url: "https://claude.ai/project/sample" }), []));
t("test set: a repeated id is refused", () => assert.ok(validateSteps([sample[0], sample[1], sample[1]]).some(p => /twice/.test(p))));

const act = (plugin, skill = "people-crm") => `Thought for 4s\nLoaded skill\n${skill} (${plugin})\nRan a command`;
t("skills: the summary wording is read too, once", () => { const r = skillsIn("Loaded tools, loaded the people-crm (command-room) skill\nLoaded skill\npeople-crm (command-room)"); assert.equal(r.loaded.length, 1); assert.equal(r.loaded[0].skill, "people-crm"); });
t("score: the version step passes on plain Claude when it names a version", () => assert.equal(scoreStep({ id: "v", version_probe: true, prompt: "{folder} v", checks: { answer_must: ["\\d+\\.\\d+\\.\\d+"] } }, { status: "ok", answer: "You're on 6.12.6. I couldn't check the folder: this chat isn't linked to your computer.", activity: "Ran 2 commands" }, S).verdict, "PASS"));
t("skills: loaded and failed lines are read", () => { const r = skillsIn("Loaded skill\na-b (command-room)\nCouldn't load skill\nc (cr)"); assert.equal(r.loaded[0].plugin, "command-room"); assert.equal(r.failed[0].skill, "c"); });

const step = { id: "s1", issue: 1, prompt: "{folder} who is Elena", checks: { answer_must: ["Elena"], answer_must_not: ["(?i)traceback"] }, closes: true };
const ok = { status: "ok", answer: "Elena Castellan is a prospect.", activity: act("command-room") };
t("score: all checks held -> PASS", () => assert.equal(scoreStep(step, ok, S).verdict, "PASS"));
t("score: (?i) patterns ignore case", () => assert.equal(scoreStep(step, { ...ok, answer: "Elena: TRACEBACK" }, S).verdict, "FAIL"));
t("score: the wrong plugin answering is a FAIL", () => assert.match(scoreStep(step, { ...ok, activity: act("cr") }, S).why.join(), /not answered by command-room/));
t("score: plain Claude answering is a FAIL", () => assert.match(scoreStep(step, { ...ok, activity: "Thought for 2s" }, S).why.join(), /plain Claude/));
t("score: no activity captured is a FAIL", () => assert.equal(scoreStep(step, { ...ok, activity: "" }, S).verdict, "FAIL"));
t("score: a skill that failed to load is a FAIL", () => assert.equal(scoreStep(step, { ...ok, activity: act("command-room") + "\nCouldn't load skill\nx (cr)" }, S).verdict, "FAIL"));
t("score: a timeout is a FAIL", () => assert.equal(scoreStep(step, { ...ok, status: "timeout" }, S).verdict, "FAIL"));
t("score: a manual check makes it CHECK-BY-HAND", () => assert.equal(scoreStep({ ...step, checks: { ...step.checks, manual: "look" } }, ok, S).verdict, "CHECK-BY-HAND"));
t("score: a file check makes it CHECK-BY-HAND", () => assert.equal(scoreStep({ ...step, checks: { ...step.checks, file_check: "events" } }, ok, S).verdict, "CHECK-BY-HAND"));
t("score: a chat that could not reach the folder is a FAIL even when the wording matches", () => assert.match(scoreStep(step, { ...ok, answer: "I can't look up Elena Castellan yet, because your Office computer isn't connected to this chat." }, S).why.join(), /did not reach the folder/));
t("score: the failed folder check in the activity is a FAIL", () => assert.equal(scoreStep(step, { ...ok, activity: act("command-room") + "\nCheck for a Command Room folder in this session\nFailed" }, S).verdict, "FAIL"));
t("score: an answer that only mentions a folder is not caught", () => assert.equal(scoreStep(step, { ...ok, answer: "Elena is in the Juniper folder under prospects." }, S).verdict, "PASS"));
t("score: a same-chat step is not judged on its plugin", () => assert.equal(scoreStep({ ...step, same_chat: true }, { ...ok, activity: "" }, S).verdict, "PASS"));

// Built from parts so no literal address sits in a shipped file (tests/test_chat_test.py).
const ONE = ["a", "example.com"].join("@"), OTHER = ["pat", "example.org"].join("@");
const three = r => [1, 2, 3].map(k => ({ ...r, run: k }));
t("runs: 3 of 3 is a PASS", () => { const r = scoreRuns(step, three(ok), S); assert.equal(r.verdict, "PASS"); assert.equal(r.passed, 3); });
t("runs: 2 of 3 is FLAKY, never a pass", () => assert.equal(scoreRuns(step, [...three(ok).slice(0, 2), { ...ok, run: 3, answer: "nothing here" }], S).verdict, "FLAKY"));
t("runs: 0 of 3 is a FAIL", () => assert.equal(scoreRuns(step, three({ ...ok, answer: "nothing here" }), S).verdict, "FAIL"));
t("runs: a missing run is NOT RUN", () => assert.equal(scoreRuns(step, three(ok).slice(0, 2), S).verdict, "NOT RUN"));
t("runs: the version step needs one run", () => assert.equal(scoreRuns({ id: "v", version_probe: true, prompt: "{folder} v", checks: { answer_must: ["\\d"] } }, [{ status: "ok", answer: "6.1.2", run: 1 }], S).verdict, "PASS"));
t("runs: a setting can ask for fewer", () => assert.equal(scoreRuns(step, [{ ...ok, run: 1 }], { ...S, runs: 1 }).verdict, "PASS"));
const wstep = { ...step, checks: { ...step.checks, file_check: "one row" } };
t("book: a recorded pass on every run makes a write step a PASS", () => assert.equal(scoreRuns(wstep, three({ ...ok, book: { ok: true } }), S).verdict, "PASS"));
t("book: a recorded fail is a FAIL", () => assert.equal(scoreStep(wstep, { ...ok, book: { ok: false, note: "no row" } }, S).verdict, "FAIL"));
t("book: not recorded yet stays for a person", () => assert.equal(scoreRuns(wstep, three(ok), S).verdict, "CHECK-BY-HAND"));
t("roll-up: a flaky step needs eyes", () => assert.equal(rollUp([step], [{ verdict: "FLAKY", why: ["2 of 3 runs passed"] }])[0].verdict, "NEEDS EYES"));
t("sends: an address that is not a test recipient is refused", () => assert.ok(validateSteps([sample[0], { ...sample[1], prompt: "{folder} email " + OTHER + " now" }], { test_recipients: [ONE] }).some(p => /not a test recipient/.test(p))));
t("sends: a test recipient is allowed", () => assert.deepEqual(validateSteps([sample[0], { ...sample[1], prompt: "{folder} email " + ONE + " now", outbound: { what: "an email", to: [ONE] } }], { test_recipients: [ONE.toUpperCase()] }), []));
t("sends: a step that sends needs recipients in the settings", () => assert.ok(validateSteps([sample[0], { ...sample[1], sends: true }], {}).some(p => /needs test_recipients/.test(p))));
const P = { verdict: "PASS", why: [], answered_by: "x" }, F = { verdict: "FAIL", why: ["bad"] }, H = { verdict: "CHECK-BY-HAND", why: [] };
const probe = { id: "v", version_probe: true, prompt: "{folder} which version", checks: { answer_must: ["\\d"] } };
t("roll-up: every step PASS and closes -> CLEAR PASS", () => assert.equal(rollUp([probe, step, { ...step, id: "s2" }], [P, P, P])[0].verdict, "CLEAR PASS"));
t("roll-up: the version step belongs to no issue", () => assert.equal(rollUp([probe, step], [F, P]).length, 1));
t("roll-up: one FAIL fails the issue", () => assert.equal(rollUp([step, { ...step, id: "s2" }], [P, F])[0].verdict, "FAIL"));
t("roll-up: a by-hand step needs eyes", () => assert.equal(rollUp([step, { ...step, id: "s2", checks: { manual: "m" } }], [P, H])[0].verdict, "NEEDS EYES"));
t("roll-up: without closes a pass still needs eyes", () => assert.equal(rollUp([{ ...step, closes: undefined }], [P])[0].verdict, "NEEDS EYES"));
t("roll-up: a missing result is NOT RUN", () => assert.equal(rollUp([step], [{ verdict: "NOT RUN", why: [] }])[0].verdict, "NOT RUN"));
t("roll-up: a step for two issues counts for both", () => assert.equal(rollUp([{ ...step, issue: [1, 2] }], [P]).length, 2));

// Owner rulings 2026-11-30: sends wait for an OK, and fresh chats are the numbered starter chats.
const PEOPLE = { test_people: ["Matthew", "Erick"] };
t("outbound: a prompt that may send must be marked", () => assert.ok(validateSteps([sample[0], { ...sample[1], prompt: "{folder} reply to the last email from Erick" }], PEOPLE).some(p => /may send/.test(p))));
t("outbound: marked outbound to a test person is fine", () => assert.deepEqual(validateSteps([sample[0], { ...sample[1], prompt: "{folder} reply to the last email from Erick", outbound: { what: "a reply email", to: "Erick" } }], PEOPLE), []));
t("outbound: to anyone else is refused", () => assert.ok(validateSteps([sample[0], { ...sample[1], prompt: "{folder} chase Pat", outbound: { what: "a chase", to: "Pat" } }], PEOPLE).some(p => /not a test person/.test(p))));
t("outbound: needs a plain what", () => assert.ok(validateSteps([sample[0], { ...sample[1], prompt: "{folder} chase Erick", outbound: { to: "Erick" } }], PEOPLE).some(p => /plain "what"/.test(p))));
t("outbound: there is no way to mark a sending prompt safe", () => assert.ok(validateSteps([sample[0], { ...sample[1], prompt: "{folder} draft a reply but do not send it", not_outbound: "kept in the book" }], PEOPLE).some(p => /may send/.test(p))));
t("outbound: the prompt must name who it goes to", () => assert.ok(validateSteps([sample[0], { ...sample[1], prompt: "{folder} reply to Pat", outbound: { what: "a reply", to: "Erick" } }], PEOPLE).some(p => /must name who/.test(p))));
t("outbound: a bare yes in the same chat may confirm a send", () => { assert.equal(isBareConfirm("yes, go ahead"), true); assert.ok(validateSteps([sample[0], sample[1], { ...sample[2], prompt: "yes, go ahead" }], PEOPLE).some(p => /may send/.test(p))); });
t("outbound: a bare yes marked outbound is fine without a name", () => assert.deepEqual(validateSteps([sample[0], sample[1], { ...sample[2], prompt: "yes, go ahead", outbound: { what: "the reply it drafted", to: "Erick" } }], PEOPLE), []));
t("outbound: a cleanup step starts its own chat", () => assert.ok(validateSteps([sample[0], sample[1], { ...sample[2], prompt: "remove the test items", cleanup: true }], PEOPLE).some(p => /cleanup step/.test(p))));
t("outbound: plain questions are not caught", () => ["who is Elena Castellan", "what did we last talk about", "which version am I on", "show my plate", "set Elena's category to Prospect", "add a note to the Sample task: call back Tuesday", "tell me about Elena", "show me messages from Erick", "what is on my schedule today", "go to the Week tab"].forEach(x => assert.equal(mayGoOut(x), false, x)));
t("outbound: sending words are caught", () => ["send it", "reply to Erick", "chase Matthew", "forward this to Erick", "invite Erick to Friday", "email Matthew the notes", "queue a draft", "draft a reply to Erick",
  "follow up with Erick", "let Erick know", "message Erick", "schedule a meeting with Erick", "share the notes with Erick", "DM Erick", "draft follow-ups", "process the last call", "triage my inbox", "apply choices", "yes, go ahead", "ok do it", "write to Erick", "close the loop with Erick", "put Erick on my calendar Friday", "sounds good, go"].forEach(x => assert.equal(mayGoOut(x), true, x)));
const ob = { id: "o1", issue: 12, outbound: { what: "a reply", to: "Erick" } };
const K = (st, k, p = "reply to Erick") => approvalKey(st, k, p);
t("approval: one OK covers one ticket, one step, one run, one prompt", () => { const a = K(ob, 1); assert.notEqual(a, K({ ...ob, issue: 15 }, 1)); assert.notEqual(a, K(ob, 2)); assert.notEqual(a, K(ob, 1, "reply to Erick now")); assert.equal(a, K(ob, 1)); });
t("approval: no OK yet waits", () => assert.equal(outboundGate(ob, 1, K(ob, 1), [], { approved: [] }), "wait"));
t("approval: its own OK runs it", () => assert.equal(outboundGate(ob, 1, K(ob, 1), [], { approved: [K(ob, 1)] }), "run"));
t("approval: another ticket's OK does not", () => assert.equal(outboundGate(ob, 1, K(ob, 1), [], { approved: [K({ ...ob, issue: 15 }, 1)] }), "wait"));
t("approval: run 1's OK does not cover run 2", () => assert.equal(outboundGate(ob, 2, K(ob, 2), [], { approved: [K(ob, 1)] }), "wait"));
t("approval: a skip wins over an OK", () => assert.equal(outboundGate(ob, 1, K(ob, 1), [], { approved: [K(ob, 1)], skipped: [K(ob, 1)] }), "skip"));
t("approval: a send tried once is never tried again", () => assert.equal(outboundGate(ob, 1, K(ob, 1), [{ id: "o1", run: 1, status: "timeout", attempted: true }], { approved: [K(ob, 1)] }), "no_retry"));
t("approval: a crash mid-send counts as tried", () => assert.equal(outboundGate(ob, 1, K(ob, 1), [{ id: "o1", run: 1, status: "attempting", attempted: true }], { approved: [K(ob, 1)] }), "no_retry"));
t("approval: a step that sends nothing needs none", () => assert.equal(outboundGate({ id: "x" }, 1, "k", [], {}), "run"));
t("score: a send not retried is NOT RUN", () => assert.equal(scoreStep(step, { status: "outbound_not_retried" }, S).verdict, "NOT RUN"));
t("score: held cleanup is NOT RUN", () => assert.equal(scoreStep(step, { status: "held_until_send_decided" }, S).verdict, "NOT RUN"));
t("score: waiting for an OK is NOT RUN, never a fail", () => assert.equal(scoreStep(step, { status: "waiting_ok" }, S).verdict, "NOT RUN"));
t("score: a skipped send is NOT RUN", () => assert.equal(scoreStep(step, { status: "skipped_by_person" }, S).verdict, "NOT RUN"));
const U = n => "https://claude.ai/chat/sample-" + n;
t("starters: the lowest unused number comes next", () => assert.deepEqual(nextStarter({ chats: { "2": U(2), "1": U(1), "3": U(3) }, used: [1] }), { n: 2, url: U(2) }));
t("starters: all used gives nothing", () => assert.equal(nextStarter({ chats: { "1": U(1) }, used: [1] }), null));
t("starters: a link off claude.ai is never opened", () => assert.equal(nextStarter({ chats: { "1": "https://example.org/x" }, used: [] }), null));
t("starters: numbers are compared as numbers", () => assert.equal(nextStarter({ chats: { "10": U(10), "9": U(9) }, used: ["9"] }).n, 10));

console.log(`\n${n} checks passed`);
