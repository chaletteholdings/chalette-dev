// Self-test with no browser and no GitHub: the folder check, prompt filling, test-set checks,
// step scoring and the issue roll-up, on made-up data. Run: node selftest.mjs  (tests/ runs it too)
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { folderDecision, fillPrompt, validateSteps, scoreStep, rollUp, skillsIn } from "./lib.mjs";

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

const P = { verdict: "PASS", why: [], answered_by: "x" }, F = { verdict: "FAIL", why: ["bad"] }, H = { verdict: "CHECK-BY-HAND", why: [] };
const probe = { id: "v", version_probe: true, prompt: "{folder} which version", checks: { answer_must: ["\\d"] } };
t("roll-up: every step PASS and closes -> CLEAR PASS", () => assert.equal(rollUp([probe, step, { ...step, id: "s2" }], [P, P, P])[0].verdict, "CLEAR PASS"));
t("roll-up: the version step belongs to no issue", () => assert.equal(rollUp([probe, step], [F, P]).length, 1));
t("roll-up: one FAIL fails the issue", () => assert.equal(rollUp([step, { ...step, id: "s2" }], [P, F])[0].verdict, "FAIL"));
t("roll-up: a by-hand step needs eyes", () => assert.equal(rollUp([step, { ...step, id: "s2", checks: { manual: "m" } }], [P, H])[0].verdict, "NEEDS EYES"));
t("roll-up: without closes a pass still needs eyes", () => assert.equal(rollUp([{ ...step, closes: undefined }], [P])[0].verdict, "NEEDS EYES"));
t("roll-up: a missing result is NOT RUN", () => assert.equal(rollUp([step], [{ verdict: "NOT RUN", why: [] }])[0].verdict, "NOT RUN"));
t("roll-up: a step for two issues counts for both", () => assert.equal(rollUp([{ ...step, issue: [1, 2] }], [P]).length, 2));

console.log(`\n${n} checks passed`);
