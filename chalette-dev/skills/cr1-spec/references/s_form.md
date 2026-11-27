# The S-form: the template every cr1 spec follows

Copy the skeleton below into a new `S<n>_<Short_Name>.md` in the pack and fill it in. Under each heading, the line starting **Good:** says what a good section looks like; delete those lines once the section is written. The notes come from the specs of the first full pack (2026-11), the critic reviews that revised them, and the review findings filed against them.

Words in angle brackets are placeholders. Keep the headings and their numbers exactly as here, so a builder, a reviewer and the recheck always find the same section in the same place.

---

## The skeleton

```
# S<n>: <name>. <one line saying what this spec covers and what it leaves as an outline>

**For <the readers: builders, the coordinator and Matthew>. Date <YYYY-MM-DD>, revised <when> after a critic's review. Base: cr1 main vX.Y.Z (`<short sha>`). Status: <Draft for Matthew's review; nothing sent to the coordinator or builders | Draft, held on Q<n> | Frozen <date>>.**
```

**Good:** the header says who it is for, the date, the base pin in exactly the form `Base: cr1 main vX.Y.Z (<short sha>)` (the recheck reads it), and a status that says plainly whether anything has gone to builders yet. Once done, it adds "loss-checked against the long draft" and the word count.

```
## Summary

<One line: what this spec is the contract for.>

1. <One sentence, true on its own, citing the D, Q or ruling it rests on.>
2. ...
```

**Good:** at most eight lines and 300 words. Matthew reads only this part, so no line leans on a later section to be true. Each line cites its authority (D12.2, Q4 default, ruling 148).

```
<One paragraph: which decision or ruling this spec turns into buildable work, what is in, and what is only outlined for a later release.>

Read it with <the neighbouring specs>. Where this spec uses something they own, it cites them. <Which spec wins where two differ.>

**How evidence is cited.** <Code as path:line at the base pin. Maps by their id. Rulings by number from the rulings file. "(C)" marks a coordinator decision, which is reversible and not an owner ruling. "Inference" marks a conclusion not read from a line.>

<The standing build rules block, word for word, from references/standing_build_rules.md.>
```

**Good:** a builder knows in one paragraph what this spec is for, which other specs to open beside it, and how to read every citation. Code citations use `path/from/repo/root.py:120` or `path/file.py:120-140`. A short key (`H:120`) is used only for a file cited many times, and only when declared once here in a table row, ``| H | `path/from/repo/root.py` |``, so the recheck can follow it.

---

```
## 1. Outcome
```

**Good:** one sentence, from the owner's side, saying what he can do once this is built. No mechanism, no code words. If it will not fit in one sentence, the spec covers two things and should be split.

```
## 2. Cut from the source for version <n>

| Id | Item in the source | Version <n> | Why |
|---|---|---|---|
```

**Good:** every item in the source (a handover, a sandbox, an issue, an older plan) is accounted for: Cut, Replaced, Changed, Not built here, Later release, or Never built (test aids). The Why column cites the ruling, the D entry or the owner's own words. A cut that rests on an open question says "Q<n> item, default cut", never just "cut". One closing line says that every item not in the table is in, sometimes changed, and which sections say how. A page spec always opens its body with this section.

```
## 3. What the owner sees
```

**Good:** plain prose, by part of the page or the run, in the owner's words. It covers the normal case, the empty case, the slow or stale case, the computer-off case and the phone. Matthew could test the finished build against this section alone. No field names, no function names.

```
## 4. Out of scope
```

**Good:** a short list. Each line names what is left out and who owns it instead (another spec, a later release, a named question, or the owner's own words). Nothing in this list appears again in section 5.

```
## 5. Design

### 5.1 The model in one paragraph
### 5.2 Constants
| Name | Value | Where it comes from |
|---|---|---|
### 5.3 onward: data, states, every action and its lane, feed and instruction changes, keep or drop of what is built today, and any later part as an outline
```

**Good:**

- **5.1** says in one paragraph what the design reads and what it writes. A builder who reads only this paragraph would not build the wrong thing.
- **5.2** is the only place a number lives: every cap, limit, wait, size and step, each with its source (a ruling, a D entry, a line of code at the pin, or "new"). Everywhere else names the constant.
- **Data shapes** name every new field or document, its writer, its home, and who reads it. A feed change is add-only and says why released pages keep working.
- **States** are one table: the thing, its state, how it looks.
- **Every action and its lane** is one table: Action, Lane, Writes, Undo. The lane is one of the three, in these words: **At once** (on the page, no run), **In seconds** (through a press and a run), **Background** (a run of minutes). An action with no Undo says "None" and why.
- **Keep, move or drop** lists every part of what is built today that this design touches, and what happens to it. A built part is named only once the page control or caller that reaches it is found.
- **A later part** is an outline only, marked so, with the conditions it needs before it can be specced.

```
## 6. People in this spec

| Where | How a person appears | Rule |
|---|---|---|
```

**Good:** one row for every place the spec shows, stores, joins or sends anything about a person: rows, panels, prompts, feeds, stored documents, live reads. Hidden and off-limits people have their own rows, and the table says what shows when the list of who is hidden cannot be read (fail closed). A stored document holds ids, never names, addresses or text about a person. The section ends by saying whether any per-person number is added.

```
## 7. Decisions this spec rests on, and questions it waits on

**Decisions (architect, reversible):** <D ids, each with a few words>
**Owner rulings it obeys:** <numbers, each with a few words>
**Coordinator decisions (reversible, not owner rulings):** <ids>

**Questions it waits on**

| Q | Default this spec assumes | What changes under the other options |
|---|---|---|
```

**Good:** every choice in the spec traces to a line here. Owner rulings and coordinator decisions are never mixed in one list. Every question is shown as open: its default is what the spec builds to, and the third column says what a builder would change if Matthew picks another option. When the spec waits on a named person's handover (a design handover, for example), it ends with those questions, numbered, each with the default the spec builds to until they answer. Nothing here presents a question as decided.

```
## 8. Pieces for builders

<One line on order: which pieces can start now, which wait on what, and which gate the whole spec waits on.>

| Piece | Build lane (page region or named function) | Depends on | Critical path | Acceptance test on the synthetic brain |
|---|---|---|---|---|

**Paper first:** <the pieces with matching, decision or privacy-fence logic, each of which gets a one-page rule checked by a reviewer before it is built.>

Each piece files as one slice issue under the tracking issue, scrubbed before it reaches GitHub.
```

**Good:** each piece is sized for one builder and one reviewer. The build lane names the code a piece owns, so two builders never hold the same files at once. Critical path says which fence it touches (privacy wall, book writes, sends, real calendar or mail actions) or "No". The acceptance test is concrete, runs on synthetic files with feeds taken from the real builder, and includes at least one case where the fence holds (a hidden person, a stale list, a released page reading the new feed).

```
## 9. Checks

**Automated** (<none run for this spec | which were run>)

| Suite | Synthetic case |
|---|---|

**Conditions a real seat must show** (stated only)
```

**Good:** new suites and extended suites are named, each with the synthetic case it adds. A released-page case is listed whenever a feed changes. Real-seat conditions are stated as conditions, never as a procedure, and never run by a builder. The line in brackets says honestly whether anything was run.

```
## 10. Must never break
```

**Good:** a short list of invariants, each with the ruling or decision it comes from. Each one can be turned into a test. The list always covers: the book is written only through the write door; released pages keep working on the new feeds; hidden people stay hidden; nothing with an outside effect (a send, a calendar change) happens without the owner's press.

```
## 11. Sources

**Read:** <files with sections or line ranges at the pin; issues by number; maps and findings by id; rulings by number>
**Not read:** <what was not read, and so what this spec does not know>. <"No test was run." when none was.>
**Commit read:** cr1 main vX.Y.Z (`<short sha>`), the same as the header's base pin.
```

**Good:** a reviewer can tell exactly how far the spec's evidence reaches. "Not read" is as honest as "Read": a gap named here is a known limit, a gap left out is a hidden one.

```
## 12. Problems with the decision sheet

1. **<What the sheet, a ruling or another spec says.>** <What the evidence says, cited. What this spec did about it. Suggested fix.>
```

**Good:** numbered, with every problem that needs Matthew's choice first, in plain words he can answer in one line. Each problem says what is wrong, what the spec did meanwhile, and a one-line suggested fix for the architect or a question for Matthew. A spec never silently corrects the sheet. Requests to a neighbouring spec go in a last item headed "Not a sheet problem: where this spec asks another spec for a change", so a builder holding both sees each one. Critic SHOULD findings that stand go here with the reason.

```
_No client, personal or money information._
```

---

## The critic's checklist

The fresh critic reads the spec against this list, and against the decision sheet, the rulings file's "in force now" page, the latest hand-over and the code at the base pin. Every finding names the commit it read.

Always **MUST**:

1. A question presented as decided, or a default written as if it were a ruling.
2. A ruling missed, including one made the same day that sits only in the hand-over or at the end of the rulings file.
3. A feature called built, present or shipped with no page control or caller found that reaches it.
4. A number outside the constants table, or two places that give the same constant different values.
5. A hidden or off-limits person who could be named, stored by name, or sent anywhere, including when the hidden list cannot be read.
6. A book write that does not go through the write door and its writers.
7. A feed field reshaped, renamed or dropped, or a feed change with no released-page case in section 9.
8. A test that would read or copy a real owner or client file.
9. Any client, personal or money detail in the spec.

Usually **SHOULD**:

10. A source item missing from section 2.
11. An action with no lane, no Undo line, or a lane not in the three words.
12. A piece too large for one builder and one reviewer, with no test a reviewer could run, or sharing a build lane with another piece without an order.
13. A piece with matching, decision or privacy-fence logic not listed under paper first.
14. A code citation the recheck cannot follow, or one not at the base pin.
15. Section 11 claiming a read the spec's own text contradicts, or hiding a gap.
16. A disagreement with the sheet or another spec fixed silently instead of listed in section 12.
17. Section 1 or section 3 written in code words Matthew cannot read.

**COULD:** wording, order and length, where nothing a builder does would change.
