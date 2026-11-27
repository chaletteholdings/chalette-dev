# The review lenses

A lens is one question a reviewer asks of the documents under review, and only that question. Each reviewer gets one lens, so eight reviewers looking eight ways find what one reader looking every way misses.

This file is the one home of the lens questions. The review run takes them from its `args`, word for word, so a change made here reaches the next run and nowhere else needs editing. To change a lens, edit it here (one change per pull request, as for everything in this repo) and say why in the CHANGELOG.

## Which lenses each size uses

| Size | Lenses, in this order | Swap in when |
|---|---|---|
| quick | `rulings`, `reach`, `safety` | A paper rule for matching or a privacy fence: keep `safety`. A plan that only orders work: `rollout` for `safety`. |
| standard | `rulings`, `reach`, `safety`, `feasibility`, `product` | A spec: `tests` for `product`. A release plan: `rollout` for `product`. Anything that touches people or counts: `people` for the weakest fit. |
| full | all eight | Never trimmed: a full review is the one that is meant to miss nothing. |

The order matters only when the run has to choose: skeptics go to must findings first, taking lenses in turn in this order, then to should findings the same way. The size caps live in the `SIZES` table in [review_workflow.md](review_workflow.md).

## Severity, the same for every lens

- **must:** the work would be wrong, unsafe or unbuildable without the change.
- **should:** clearly better, and worth doing in the same release.
- **consider:** optional. Not put to a skeptic, and reported as not verified.

A finding is an **owner question** when only Matthew can settle it: it touches one of his rulings, privacy, a client, money, or a critical behaviour (one that can write the wrong thing, send without his word, expose information, or stop the Hub or Maintenance). The reviewer says what he must decide and never decides it for him.

## The eight lenses

Copy the key and the question into `args.lenses` as `{"key": "...", "ask": "..."}`.

### rulings: rulings and work in flight

Every size. The first lesson of the build: a document written this morning can be wrong by a ruling made this afternoon in another chat.

> Does the document contradict, ignore, restate wrongly or duplicate a ruling of Matthew's, a coordinator or architect decision, or work already built, in a train, or parked? Start from the context reader's same-day list: a ruling made today may postdate the document. Is anything the document proposes already done at the commit? Is anything it treats as new already tracked under an issue number? Does its order collide with a train in flight? Does it present a question that is Matthew's to decide as if it were decided? For each finding, quote the document's line and the ruling or issue it conflicts with.

### reach: shipped and reachable

Every size. The second lesson of the build: a function can be written, tested and released and still reach nobody, because nothing on the page or in a task calls it.

> For every feature, fix or behaviour the document says exists, ships, is built, is on main or is on Internal, find what reaches it at the commit: the control on the page, the press handler, the scheduled task step, the instruction file line, or the caller in code. A function with no caller is built, not reachable. A flag that nothing sets is off. For every feature the document plans, name the control or caller that will reach it, or say that the document does not name one. Apply the same test to any release note the document cites: a release note may name only features a press or a task reaches.

### safety: safety and privacy

Every size.

> Where could the document cause a wrong write to the owner's record, a double send, a send or calendar change without the owner's word, a lost change, or a leak of an off-limits or personal person's details? For each, name the guard that exists at the commit, with its line, and what the document must add. Check that every new path fails closed: when a list it depends on is missing, stale or unreadable, does it hold back or let through? Check the Undo for every new action, and what happens to anything waiting while the owner's computer is off or the run is slow.

### feasibility: will it work

Standard and full.

> Test each piece of the design against the code at the commit and the platform's limits: document and batch sizes, version pins, writers that can run at the same time, listing limits, timing on a slow seat, and what a scheduled task can and cannot do. Where the document gives a number (a limit, a wait, a size, a speed), find what it rests on: a measurement with its date, build and seat, or nothing. Where it says one thing can serve several callers, check what each caller needs. Name the smallest change that makes each failing piece work.

### product: the owner's product

Standard and full.

> Does the document deliver what Matthew asked for, in his own words given above, and what the specs it cites describe? Map each requirement family to the release or slice that carries it, and name what falls through. Is anything he excluded still in? Is anything he asked for missing? What would a client still find broken or confusing on the first day that no part of the document fixes? Is every acceptance test one Matthew can see and run himself, written from the client's side?

### people: people and data

Full; standard when the document touches people, names or counts.

> Matthew asked that people be a field across the build. For every object the document touches (a to-do, a commitment, a meeting, a thread, a body of work), how does it carry its people at the commit: a stable id or a typed name? What breaks if it stays a typed name? Is each count defined once, in one place, and does the document's word for each object match the code's own model? Name the smallest change and the release that must carry it.

### rollout: order and rollout

Full; standard for a release plan.

> Is the order right? For each release or slice, what does it really depend on, and is that built? Can the data change while pages already released keep working, so that an old page reads a new feed safely? What must a seat do at each step (update, say a phrase, approve a task), and does the document count it? Is every step toward clients gated on Matthew's word and his own test, with Command Room Internal first? What is on the critical path, and what could be cut without hurting a client's first week? Is any estimate defensible from the record?

### tests: tests and checks

Full; standard for a spec.

> For every piece the document asks builders to make, is there an acceptance test that can fail, written from the client's side, and a check the battery or a suite will run? Does any test rest on a hand-written sample row that could hide a field no builder writes, where the real builder could supply it? Does any measurement or corpus need the owner's real files (never allowed: it must be generated)? What does the battery demand of the new code (a new task, helper, skill or page control) that the document does not budget for? What must never break, and which check proves it still holds?

## Writing a new lens

Rarely needed. A new lens earns its place when a review missed a class of problem that no lens asks about; the completeness critic's findings are where that shows. A good lens is one question, names what to read first, asks for evidence at the commit, and can come back empty. Add it here with the sizes it runs in, and adjust the size table above.
