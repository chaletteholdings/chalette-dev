# The standing build rules

Every cr1 spec carries the block below, word for word, under its header and before section 1. Builders read it in every spec they open, so it is repeated on purpose: these are rules, not numbers, and rules survive copying. When a rule changes, it changes here first, then in `docs/BUILD_METHOD.md`, and the specs still open are updated the same day (cr1-current).

## The block

```
**Standing build rules (every spec repeats these).** Book writes go only through the write door and its writers. Feeds add fields and never reshape or drop one, because released pages read new feeds. Builders use synthetic files only, and page tests take every feed from the real builder. Paper first: a piece with matching, decision or privacy-fence logic gets a one-page rule, checked by a reviewer, before it is built. Each builder stays in its piece's build lane. Scrub before anything reaches GitHub. A new task, helper or skill meets the battery's house rules.
```

The block matches the standing build rules in `docs/BUILD_METHOD.md` (its sections 5 and 6). If the two ever differ, the method is fixed or this block is, by pull request, the same day.

## What each rule means

### 1. Book writes go only through the write door and its writers

The book is the owner's record: the event log and everything derived from it. Every change to it goes through the access layer's write door and a writer registered there; readers return evidence and write nothing (cr1 `docs/DECISIONS.md`, the one access layer). So a spec never designs a page, a run or a helper that writes the book any other way. A new writer is added to the write door's list and its table in cr1 (`command-room/shared/WORKSPACE_ACCESS.md`), and section 8 names the piece that adds it. The page itself never writes the book: it saves a press, and a run applies the press through a writer.

### 2. Feeds add fields and never reshape or drop one

A published Hub page is replaced only when the owner finishes an update, so pages already released keep reading every new feed. A spec adds fields; it never renames, reshapes or drops one, and it never changes what an existing field means without saying so in section 5 and testing a released page on it. A cut that needs a page change ships the page first and the feed change a release later. Before any field is dropped, read its readers in every released page. Section 9 always carries a released-page case when a feed changes.

### 3. Builders use synthetic files only, and page tests take every feed from the real builder

Builders and checkers generate every probe file, fixture and corpus themselves. They never read, list or copy a real owner's or client's document, not even as a temporary copy deleted afterwards. A page suite takes each feed from the real builder run on the synthetic brain; a hand-written feed row is allowed only as an edit of a built one, because hand-written feeds hide fields no builder writes. Every acceptance test in section 8 says what synthetic case it runs.

### 4. Paper first

A piece with matching logic (joining a person, a meeting or a mail thread to a record), decision logic (what is late, what is suggested, what closes) or privacy-fence logic (who is hidden, what a page may show) gets a one-page rule before any code is written. A reviewer checks the rule on paper, and only then is it built. Two paper checks once found ten holes in twenty minutes where five build rounds had not converged. Section 8 of every spec lists its paper-first pieces.

### 5. Each builder stays in its piece's build lane

A piece names the code it owns: a page region or a named function. Its builder changes only that, plus the tests and generated files the piece needs. Anything else the builder finds goes to the coordinator as a new item, not into the same pull request. This is what lets several builders work at once without holding the same files, and what keeps each review small enough to finish in one round.

### 6. Scrub before anything reaches GitHub

No client, prospect, partner, family member or other real person outside the team, and no money figure, goes into an issue, a comment, a pull request, a commit or a file name. Run cr1-scrub on every one, including the slice issues filed from a spec's section 8. Describe a case by its shape ("a seat with three mail accounts"), never by a name. A spec itself holds none of this, so its pieces can be copied out safely.

### 7. A new task, helper or skill meets the battery's house rules

The battery's guards check that every new part of Command Room is registered where the rest of the system expects it. A spec that adds one names, in section 8, the piece that does the registration, so it is built with the part and not discovered three battery rounds later. The usual demands:

- **A new scheduled task:** registered in the orchestrator map and the schedules, with its display name and its receipt types, or composed deliberately outside them; its output contract where the guards look for it.
- **A new helper:** takes the workspace root first and answers with defaults; a reader never writes; a writer has its row on the write door's list and table.
- **Ledger reads** go through the scoped reader that keeps personal records out, never a raw read of the log.
- **A new event type** only with its entry in the event type list (`command-room/shared/EVENT_TYPES.md`) and its schema; otherwise, use an existing type.
- **A new skill:** the access preamble, its environment support row, the skill counts, its trigger rows, and the regenerated indexes.
- **The page:** no colour outside the palette tokens; one name per top-level declaration; generated name lists regenerated.
- **Tests:** no today-or-future date literals, no real person's name, temporary folders through the shared helper, fixtures copied from the shared synthetic workspace.

The guards in cr1 are the authority. Where this list and a guard disagree, the guard wins and this list is fixed by pull request. Ana owns the battery and its guards: a spec that needs a guard changed sends that to her, and never designs around one.

## When a spec cannot meet a rule

It does not bend the rule quietly. A spec that needs an exception lists it in section 12 as a problem and, where it touches the owner's data, privacy or a critical behaviour, as a question for Matthew on the decision sheet. Until the answer comes, the piece that needs the exception is not built.
