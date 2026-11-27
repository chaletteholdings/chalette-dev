# The review run

The script below is the whole review: one launch of the Workflow tool in Claude Code. It is a template only in that everything specific to one review comes in through `args`; the script itself does not change from run to run. Copy it from `export const meta` to the last line, unchanged, as the Workflow tool's `script`, and pass the args described here.

The Workflow tool saves every script it runs to a file and returns that path and a run id. Keep both: they are what a resume needs.

## The stages

| Stage | Who | What they produce |
|---|---|---|
| Context | one context reader (and, when no maps were given, one scoper) | The rulings in force, every ruling and decision made today or after the documents were written, the latest hand-over, the work in flight, and whether the clone is at the commit. Earlier work passed as `prior` reaches every agent with its recheck result. |
| Map | one reader per area (standard and full) | One map file each in the output folder, starting with the `Base:` line |
| Review | one reviewer per lens | Findings with severity, evidence at the commit, a recommendation, tags, and whether it is Matthew's question |
| Verify | one skeptic per must or should finding up to the size's cap (in a quick review, each skeptic takes up to four) | A verdict: holds or not, a corrected claim, confidence, the ruling that settles it, the caller that reaches it |
| Close | a completeness critic, then a scribe | What everyone missed; then `90_findings.md`, with the ledger rows |

## The sizes

This table is the one home of the size numbers. The skill and the method cite it; nothing else restates the caps.

| Size | Maps | Lenses (at most) | Skeptics (at most) | Findings per skeptic | Findings per lens (at most) | Agents, about | Who may start it |
|---|---|---|---|---|---|---|---|
| quick | 0 | 3 | 2 | 4 | 5 | 8 | Anyone running the build: architect, coordinator, a builder on a paper rule |
| standard | 4 | 5 | 13 | 1 | no cap | 25 | The architect or the coordinator, after the usage check |
| full | 18 | 8 | 92 | 1 | no cap | 120 | Only on Matthew's explicit word in this chat, given after he saw the usage reading |

**What a quick review cost when it was first run** (2026-11-27, one 1,300-word paper plan, a Team seat): 8 agents, about 40 minutes, about 1.8 million agent tokens, 16 points of the five-hour window and 3 of the week. At that run's limits its three reviewers returned 36 findings and two skeptics checked 2 of them; the per-lens and per-skeptic limits above came from that. A standard or full review costs a multiple of this: read usage first, every time.

Every run also has one context reader, one critic and one scribe, and a scoper when maps were not given. Over a cap, nothing is dropped silently: the run logs which lenses, maps or findings were left out, and the scribe lists the findings that no skeptic checked under "Not verified".

## The args

All paths are absolute. Private paths come from this computer's `config/machine.local.json` (its `cr1_clone` and `workroom` keys), which cr1-start writes and git never tracks. Never write a private path into this repo.

| Key | Required | What it is |
|---|---|---|
| `size` | yes | `quick`, `standard` or `full` |
| `tag` | yes | A short name for this review, unique in the findings ledger, date first: `1126-s1`. It prefixes every finding id. |
| `date` | yes | Today, `YYYY-MM-DD`, read from the clock (`date`) before launch. The script cannot read the clock. |
| `question` | yes | One sentence: the decision this review informs. |
| `docs` | yes | The documents under review, as a list of paths. |
| `repo` | yes | The cr1 clone the team reads. Use one that nothing pulls while the run is going (a read-only clone, or a worktree at the commit). |
| `commit` | yes | The commit the team reads, from `git -C <repo> rev-parse --short HEAD`. |
| `base` | yes | The words for it: `cr1 main v6.12.5`. |
| `workroom` | yes | The private workroom folder. |
| `rulings` | yes | The rulings file in the workroom, or `none: <why>`. |
| `handover` | yes | The newest hand-over note in the workroom, or `none: <why>`. |
| `out` | yes | The output folder, inside the workroom: `<workroom>/reviews/<date>_<tag>`. Create it before launch. Never a folder inside a repo. |
| `usage_reading` | yes | What the usage tool said just before launch, in words, or `no usage tool in this session`. |
| `lenses` | yes | The chosen lenses from [lenses.md](lenses.md), each `{"key": "...", "ask": "..."}`, the ask copied word for word. |
| `owner_said_go` | full only | `true`, set only after Matthew said go to a full review in this chat. The script refuses a full run without it. |
| `owner_words` | no | Matthew's own words that bind this work, verbatim, typos kept. |
| `maps` | no | For standard and full: the areas to map, each `{"key": "01_short_name", "scope": "what to read and what to write down"}`. Leave it out and the scoper proposes them. |
| `prior` | no | Earlier maps or findings files this review builds on, each as one line: its path and what cr1-current's recheck said of it ("recheck at c677c3c: 41 unchanged, 3 moved, 2 changed"). Recheck before passing them; a map the last release close-out lists as touched is mapped again, not passed here. |

A launch looks like this (placeholders in angle brackets):

```
Workflow({
  script: <the script below>,
  args: {
    size: "standard", tag: "1126-s1", date: "2026-11-26",
    question: "Is spec S1 ready for builders?",
    docs: ["<workroom>/design/S1_Speed.md"],
    repo: "<cr1 read clone>", commit: "c677c3c", base: "cr1 main v6.12.5",
    workroom: "<workroom>", rulings: "<workroom>/notes/<rulings file>.md",
    handover: "<workroom>/notes/<newest hand-over>.md",
    out: "<workroom>/reviews/2026-11-26_1126-s1",
    usage_reading: "five-hour window at 22 percent, weekly at 30 percent, read at 14:05",
    lenses: [{key: "rulings", ask: "<from lenses.md>"}, ...],
    owner_words: []
  }
})
```

## Good map areas

A map is one area that a reviewer will need to be exact about, written down once so seven reviewers do not each read the same code. For a standard review, four areas usually cover it: the code the documents change (one or two areas by subsystem), the specs and earlier reviews they rest on, and the platform's limits where the design leans on them. For a full review, one area per page or subsystem the documents touch, plus the rulings by topic, the work in flight, earlier reviews and measurements, the repo's own architecture record, the platform's limits, and one sceptical reading of the documents' own claims and numbers. Each scope says what to read (paths, issue numbers) and what to write down; "never read a large file whole: grep, then read line ranges" belongs in every scope over a big file.

## When a limit stops the run

A usage limit shows up as agents that come back empty. After each stage the script counts them; if more than half of a stage came back empty, or the context reader or the scribe did, it stops and returns `stopped: true` with the stage it reached. It does not write a half-finished findings file.

Then:

1. Do not start a new run, and do not edit the script.
2. Note the run id and the script path from the tool result.
3. Tell Matthew in one line what finished, what waits, and when the window resets.
4. After the reset, read usage again, then relaunch with `Workflow({scriptPath: "<the saved script>", resumeFromRunId: "<run id>"})` and the same args. Work before the first empty agent comes back from the cache at once; that agent and everything after it runs again.

A run stopped by the owner's token budget (a "+500k" style limit on the turn) stops the same way and resumes the same way.

## What it returns

`stopped`, and when it finished: the commit and base it read, the size, the tag, the findings file path, the map paths, the counts (findings, checked, held, refuted, over the cap, consider, the critic's new ones), whether the clone was at the commit, the same-day rulings, the scribe's "Read this first" lines and questions for Matthew, and every stage that had empty agents.

## The tag list

Findings take their tags from the `TAGS` line in the script, so the ledger stays searchable: add a tag there, do not invent a synonym in a finding.

## The script

```js
export const meta = {
  name: 'cr1-review',
  description: 'Adversarial review of a Command Room plan or spec: context, maps, lenses, skeptics, a completeness critic and a scribe, in three sizes',
  whenToUse: "Before builders start from a cr1 plan, spec or build document. Sizes: quick, standard, full (full only on Matthew's word, after a usage check).",
  phases: [
    { title: 'Context', detail: 'rulings in force, rulings made today, the latest hand-over, the commit' },
    { title: 'Map', detail: 'one reader per area writes a map file (standard and full only)' },
    { title: 'Review', detail: 'one reviewer per lens' },
    { title: 'Verify', detail: 'one skeptic per must or should finding, up to the size cap' },
    { title: 'Close', detail: 'a completeness critic, then a scribe writes the findings file' },
  ],
}

// The one table of sizes. Change the caps here only; the skill and the method cite this table.
const SIZES = {
  quick:    { maps: 0,  lenses: 3, skeptics: 2,  per_skeptic: 4, per_lens: 5 },
  standard: { maps: 4,  lenses: 5, skeptics: 13, per_skeptic: 1, per_lens: 0 },
  full:     { maps: 18, lenses: 8, skeptics: 92, per_skeptic: 1, per_lens: 0 },
}

// The tag vocabulary for findings. Add a tag here; never a synonym in a finding.
const TAGS = '#rulings #reach #safety #privacy #people #data #feasibility #platform #speed #product #ux #rollout #tests #process'

// ---- Inputs ----
const A = args || {}
const REQUIRED = ['size', 'tag', 'date', 'question', 'docs', 'repo', 'commit', 'base', 'workroom', 'rulings', 'handover', 'out', 'usage_reading', 'lenses']
const missing = REQUIRED.filter(k => A[k] === undefined || A[k] === null || A[k] === '' || (Array.isArray(A[k]) && A[k].length === 0))
if (missing.length > 0) throw new Error('cr1-review: missing args: ' + missing.join(', ') + '. See references/review_workflow.md.')
const SIZE = SIZES[A.size]
if (SIZE === undefined) throw new Error('cr1-review: size must be quick, standard or full')
if (A.size === 'full' && A.owner_said_go !== true) throw new Error('cr1-review: a full review needs owner_said_go: true, set only after Matthew said go in this chat, after he saw the usage reading')
if (Array.isArray(A.docs) === false) throw new Error('cr1-review: docs must be a list of paths')
const badLens = A.lenses.filter(l => l === null || typeof l.key !== 'string' || typeof l.ask !== 'string')
if (badLens.length > 0) throw new Error('cr1-review: each lens needs a key and an ask, copied from references/lenses.md')

let LENSES = A.lenses
if (LENSES.length > SIZE.lenses) {
  log(`A ${A.size} review takes at most ${SIZE.lenses} lenses. Left out: ${LENSES.slice(SIZE.lenses).map(l => l.key).join(', ')}`)
  LENSES = LENSES.slice(0, SIZE.lenses)
}

const failures = []
function mostlyEmpty(stage, got, total) {
  const empty = total - got
  if (empty > 0) failures.push(`${stage}: ${empty} of ${total} agents came back empty`)
  return total > 0 && empty * 2 > total
}
function stop(stage) {
  log(`Stopped at ${stage}: too many agents came back empty, which is what a usage limit looks like. Resume this run after the window resets.`)
  return { stopped: true, stopped_at: stage, commit: A.commit, base: A.base, size: A.size, tag: A.tag, failures,
    resume: 'Read usage again, then relaunch with Workflow({scriptPath, resumeFromRunId}) and the same args.' }
}

// ---- The rules every agent works under ----
const OWNER = (Array.isArray(A.owner_words) && A.owner_words.length > 0)
  ? 'Matthew\'s own words that bind this work, verbatim, typos kept:\n' + A.owner_words.map(w => '- "' + w + '"').join('\n')
  : 'No owner words were given for this review.'
const PRIOR = (Array.isArray(A.prior) && A.prior.length > 0)
  ? 'EARLIER WORK THIS REVIEW BUILDS ON, with its recheck result (read it, but trust only what the recheck left unchanged or moved; anything changed or stale is read again at the commit):\n' + A.prior.map(p => '- ' + p).join('\n')
  : 'This review builds on no earlier maps or findings.'

const PRE = `You are one member of a review team for Matthew, the non-technical owner of Command Room, a Claude plugin built in the repo chaletteholdings/cr1. The team reviews documents before anyone builds from them. Your job is to find what is wrong, missing or risky, with evidence. It is not to praise or to agree.

WHAT IS UNDER REVIEW
${A.docs.map(d => '- ' + d).join('\n')}
The question this review answers: ${A.question}

WHERE THINGS ARE
- REPO: ${A.repo}, read at ${A.base}, commit ${A.commit}. Before you cite anything, run git -C "${A.repo}" rev-parse --short HEAD. If it is not ${A.commit}, read every file with git -C "${A.repo}" show ${A.commit}:<path> instead of opening it, and say so in your output.
- WORKROOM (private notes: rulings, hand-overs, plans): ${A.workroom}
- OUTPUT FOLDER (the team's shared output): ${A.out}

${OWNER}

${PRIOR}

HARD RULES
1. Read only. The one thing you may write is your own output file in the OUTPUT FOLDER, when your instructions name one. Do not edit, move or delete anything else. In the REPO, never checkout, switch, pull, fetch, reset, stash or commit.
2. Never open the owner's real Command Room data (his record files, mail, meeting notes) or any client folder. Read the documents under review, the workroom files named in this prompt, and the repo's code, docs, tests and fixtures. If a check needs sample files, say how to generate them; never sample real ones.
3. Scrub everything you write. Your output goes to builders, and parts of it may be posted to GitHub. Write no client, prospect, company or family names, no people's names except the team roles Matthew, Erick, Ana and Carlos, no money figures, no email addresses, no folder paths other than those in this prompt, and no message, meeting or to-do text copied from real data. Describe such things by their shape, for example "a client with three mailboxes".
4. GitHub is read only: gh issue view, gh pr view, gh pr list, gh pr diff and gh api GET calls on chaletteholdings/cr1. Never comment, label, edit, merge or close.
5. Change nothing anywhere: no tests or batteries, no servers, no scheduled tasks, no messages to other sessions, no mail or Slack.
6. Cite evidence for every fact: a repo path with a line or range at the commit (path/to/file.py:123 or path/to/file.py:120-140), a workroom file and section, or an issue or PR number. Keep citations in exactly that form, so they can be rechecked after the code moves. A short key (H:123 for one file you cite often) is allowed only when your map declares it near its top in a table row: | H | \`command-room/shared/scripts/cockpit_helpers.py\` |, with the path from the repo root, never from your own computer. An undeclared key cannot be rechecked. Mark inference as inference. Say plainly what you did not read.
7. A feature is shipped only when you have found the control on the page, the press handler, the scheduled task step or the caller that reaches it at the commit. A function with no caller is "built, not reachable". Say which.
8. Plain words, short sentences. No em dashes or en dashes as punctuation. No exclamation marks.`

// ---- Schemas ----
const STR = { type: 'string' }
const STRS = { type: 'array', items: { type: 'string' } }
const FINDING = {
  type: 'object',
  properties: {
    title: STR,
    severity: { type: 'string', enum: ['must', 'should', 'consider'] },
    claim: { type: 'string', description: 'one checkable claim about the documents: what is wrong, missing or risky' },
    evidence: { type: 'array', items: { type: 'string' }, description: 'repo path:line at the commit, workroom file and section, or issue or PR number' },
    recommendation: STR,
    affects: { type: 'array', items: { type: 'string' }, description: 'the releases, specs, slices or documents this changes' },
    tags: { type: 'array', items: { type: 'string' }, description: 'from the tag list only' },
    owner_question: { type: 'boolean', description: 'true when only Matthew can settle it: one of his rulings, privacy, a client, money or a critical behaviour' },
  },
  required: ['title', 'severity', 'claim', 'evidence', 'recommendation', 'affects', 'tags', 'owner_question'],
}
const CONTEXT_SCHEMA = {
  type: 'object',
  properties: {
    head_matches: { type: 'boolean', description: 'true if the repo HEAD is the commit' },
    head_seen: STR,
    rulings_in_force: { type: 'array', items: { type: 'object', properties: { id: STR, line: STR, date: STR, by_owner: { type: 'boolean', description: 'true for a ruling of Matthew, false for a coordinator or architect decision' } }, required: ['id', 'line', 'date', 'by_owner'] } },
    same_day: { type: 'array', items: { type: 'string' }, description: 'every ruling or decision dated the review date or after the documents were written: id and one line' },
    in_flight: { type: 'array', items: { type: 'string' }, description: 'work built, in a train or parked that the documents touch, with issue or PR numbers' },
    doc_bases: { type: 'array', items: { type: 'string' }, description: 'each document under review with the date and commit it says it was written against' },
    predates: { type: 'array', items: { type: 'string' }, description: 'each place a document predates a ruling or decision that changes it: the document line and the ruling' },
    not_read: STRS,
  },
  required: ['head_matches', 'head_seen', 'rulings_in_force', 'same_day', 'in_flight', 'doc_bases', 'predates', 'not_read'],
}
const SCOPE_SCHEMA = {
  type: 'object',
  properties: { maps: { type: 'array', items: { type: 'object', properties: { key: STR, scope: STR }, required: ['key', 'scope'] } } },
  required: ['maps'],
}
const MAP_SCHEMA = {
  type: 'object',
  properties: {
    map_path: STR,
    read_at: { type: 'string', description: 'the commit you read' },
    summary: { type: 'string', description: 'five to ten sentences a planner must know from this area' },
    key_facts: { type: 'array', items: { type: 'object', properties: { fact: STR, evidence: STR }, required: ['fact', 'evidence'] } },
    surprises: STRS,
    not_read: STRS,
  },
  required: ['map_path', 'read_at', 'summary', 'key_facts', 'surprises', 'not_read'],
}
const FIND_SCHEMA = {
  type: 'object',
  properties: { read_at: STR, findings: { type: 'array', items: FINDING }, strengths: STRS, not_read: STRS },
  required: ['read_at', 'findings', 'strengths', 'not_read'],
}
const VERDICT_SCHEMA = {
  type: 'object',
  properties: {
    id: { type: 'string', description: 'the finding id you checked, exactly as given' },
    read_at: STR,
    holds: { type: 'boolean' },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    corrected_claim: { type: 'string', description: 'the claim as it should read after your check; empty if it holds exactly as written' },
    settled_by: { type: 'string', description: 'a ruling or decision id that already settles, changes or removes the finding; empty if none' },
    reach: { type: 'string', description: 'for a claim that something is shipped, built or on main: the control or caller with its line, or not reachable, or not applicable' },
    evidence: STRS,
    note: STR,
  },
  required: ['id', 'read_at', 'holds', 'confidence', 'corrected_claim', 'settled_by', 'reach', 'evidence', 'note'],
}
const VERDICTS_SCHEMA = { type: 'object', properties: { verdicts: { type: 'array', items: VERDICT_SCHEMA } }, required: ['verdicts'] }
const CRITIC_SCHEMA = {
  type: 'object',
  properties: {
    read_at: STR,
    findings: { type: 'array', items: FINDING },
    conflicts: { type: 'array', items: { type: 'object', properties: { ids: STRS, why: STR }, required: ['ids', 'why'] } },
    unread_sources: STRS,
  },
  required: ['read_at', 'findings', 'conflicts', 'unread_sources'],
}
const SCRIBE_SCHEMA = {
  type: 'object',
  properties: {
    file: STR,
    read_this_first: STRS,
    owner_questions: STRS,
    counts: { type: 'object', properties: { must: { type: 'integer' }, should: { type: 'integer' }, critic: { type: 'integer' }, not_verified: { type: 'integer' }, refuted: { type: 'integer' } }, required: ['must', 'should', 'critic', 'not_verified', 'refuted'] },
  },
  required: ['file', 'read_this_first', 'owner_questions', 'counts'],
}

// ---- Context: what is already decided, above all today ----
phase('Context')
const needScope = SIZE.maps > 0 && (Array.isArray(A.maps) === false || A.maps.length === 0)
const [ctx, scoped] = await parallel([
  () => agent(`${PRE}

YOU ARE THE CONTEXT READER. Nobody reviews until the team knows what is already decided, above all today. A document written this morning can be wrong by a ruling made this afternoon in another chat, and a review that misses that ruling reports settled questions as open.

Read, in this order:
1. The rulings file: ${A.rulings}. Its "in force now" front page if it has one. Then, in full, every ruling and decision dated ${A.date}, and every one dated after the documents under review were written.
2. The latest hand-over: ${A.handover}, in full.
3. The first 40 lines of each document under review, for the date and commit it says it was written against.
4. git -C "${A.repo}" rev-parse --short HEAD, and git -C "${A.repo}" log --oneline -1 ${A.commit}.
If the rulings file or the hand-over is given as "none", say so in not_read and go on.

Return whether HEAD is the commit, the rulings in force that bear on the documents, the same-day list, the work in flight the documents touch, each document's own date and commit, and every place a document predates a ruling or decision that changes it, quoting the document line and the ruling.`,
    { label: 'context', phase: 'Context', schema: CONTEXT_SCHEMA }),
  () => needScope
    ? agent(`${PRE}

YOU ARE THE SCOPER. Propose at most ${SIZE.maps} map areas for this review. A map is one area a reviewer must be exact about (a page, a subsystem, the specs the documents rest on, earlier reviews and measurements, the platform's limits, the documents' own claims and numbers), written down once so the reviewers do not each read the same sources. Skim the documents under review and the repo's layout to choose. For each area give a key like "01_short_name" and a scope: the exact paths and issue numbers to read, and what the map must write down. Any scope over a large file says to grep and read line ranges, never the whole file.`,
      { label: 'scope', phase: 'Context', schema: SCOPE_SCHEMA })
    : Promise.resolve(null),
])
if (ctx === null) return stop('Context')
if (needScope && scoped === null) return stop('Context')
if (ctx.head_matches === false) log(`The clone is at ${ctx.head_seen}, not ${A.commit}. Agents read through git show at the commit.`)
log(`Context: ${ctx.rulings_in_force.length} rulings in force, ${ctx.same_day.length} made today or after the documents, ${ctx.predates.length} places a document predates one`)

const CTX = `WHAT IS ALREADY DECIDED (from the context reader, read at ${A.commit})
${JSON.stringify(ctx)}
A ruling or decision in this list wins over the documents under review. The same-day list is the newest word.`

// ---- Map ----
let MAPS = []
if (SIZE.maps > 0) {
  MAPS = needScope ? scoped.maps : A.maps
  if (MAPS.length > SIZE.maps) {
    log(`A ${A.size} review maps at most ${SIZE.maps} areas. Left out: ${MAPS.slice(SIZE.maps).map(m => m.key).join(', ')}`)
    MAPS = MAPS.slice(0, SIZE.maps)
  }
}
let maps = []
if (MAPS.length > 0) {
  phase('Map')
  maps = (await parallel(MAPS.map(m => () =>
    agent(`${PRE}

${CTX}

YOU ARE A MAP READER. YOUR AREA: ${m.key}
${m.scope}

OUTPUT
Write your map as Markdown to: ${A.out}/${m.key}.md
Start it with a title, then the line "Base: ${A.base} (${A.commit})" on its own, then the date ${A.date} and a five-line summary. Use tables where they help. Every fact carries its evidence in the cited form. End with "Not read" and "Open questions". Write a map another agent can rely on without re-reading your sources: complete and exact beats short.
Then return the structured summary. map_path is the file you wrote.`,
      { label: `map:${m.key}`, phase: 'Map', schema: MAP_SCHEMA })
  ))).filter(Boolean)
  if (mostlyEmpty('Map', maps.length, MAPS.length)) return stop('Map')
  log(`${maps.length} of ${MAPS.length} maps written`)
}

// ---- Review: one reviewer per lens ----
phase('Review')
const MAPLIST = maps.length > 0
  ? `The team's maps are in ${A.out}: ${maps.map(m => m.map_path).join(', ')}. Read the ones that bear on your lens in full and skim the rest. Go to the sources whenever a map is not exact enough for your point.`
  : 'This review has no maps. Read the documents under review in full and go to the sources yourself.'
const lensOut = (await parallel(LENSES.map(l => () =>
  agent(`${PRE}

${CTX}

YOU ARE A REVIEWER. LENS: ${l.key}
${MAPLIST}

YOUR QUESTION
${l.ask}

Return findings a planner can act on. Each finding states one checkable claim about the documents under review, with evidence and a concrete recommendation. Severity: "must" means the work would be wrong, unsafe or unbuildable without the change; "should" means clearly better; "consider" is optional. Set owner_question to true when only Matthew can settle it (one of his rulings, privacy, a client, money, or a critical behaviour): say what he must decide, and never decide it for him. Tags come from this list only: ${TAGS}. ${SIZE.per_lens > 0 ? `This is a ${A.size} review: return at most ${SIZE.per_lens} findings, the most serious first.` : 'Ten sharp findings beat thirty vague ones.'} Also return the strengths the evidence supports, and what you did not read.`,
    { label: `lens:${l.key}`, phase: 'Review', schema: FIND_SCHEMA })
    .then(r => (r === null ? null : { lens: l.key, r }))
))).filter(Boolean)
if (mostlyEmpty('Review', lensOut.length, LENSES.length)) return stop('Review')

const all = []
const RANK = { must: 0, should: 1, consider: 2 }
lensOut.forEach(lo => {
  let fs = lo.r.findings.slice().sort((a, b) => RANK[a.severity] - RANK[b.severity])
  if (SIZE.per_lens > 0 && fs.length > SIZE.per_lens) {
    log(`Lens ${lo.lens} returned ${fs.length} findings; a ${A.size} review keeps the ${SIZE.per_lens} most serious. Left out: ${fs.slice(SIZE.per_lens).map(f => f.title).join(' | ')}`)
    fs = fs.slice(0, SIZE.per_lens)
  }
  fs.forEach((f, i) => all.push({ ...f, id: `${A.tag}.${lo.lens}-${i + 1}`, lens: lo.lens }))
})

// Skeptics go to must findings first, then should, taking lenses in turn, so a cap never starves a lens.
function inTurn(list) {
  const queues = LENSES.map(l => list.filter(f => f.lens === l.key))
  const out = []
  let more = true
  for (let i = 0; more; i++) {
    more = false
    queues.forEach(q => { if (i < q.length) { out.push(q[i]); more = true } })
  }
  return out
}
const ranked = inTurn(all.filter(f => f.severity === 'must')).concat(inTurn(all.filter(f => f.severity === 'should')))
const toCheck = ranked.slice(0, SIZE.skeptics * SIZE.per_skeptic)
const overCap = ranked.slice(SIZE.skeptics * SIZE.per_skeptic)
const batches = []
for (let i = 0; i < toCheck.length; i += SIZE.per_skeptic) batches.push(toCheck.slice(i, i + SIZE.per_skeptic))
const consider = all.filter(f => f.severity === 'consider')
log(`${all.length} findings: ${ranked.length} must or should, ${consider.length} consider`)
if (overCap.length > 0) log(`${overCap.length} must or should findings are over the ${A.size} cap (${SIZE.skeptics} skeptics, ${SIZE.per_skeptic} each) and are reported as not verified: ${overCap.map(f => f.id).join(', ')}`)

// ---- Verify: one skeptic per finding ----
phase('Verify')
const findingText = f => `FINDING ${f.id} (${f.severity}, lens ${f.lens})
Title: ${f.title}
Claim: ${f.claim}
Evidence given: ${f.evidence.join(' | ')}
Recommendation: ${f.recommendation}`
const verdictLists = await parallel(batches.map((batch, b) => () =>
  agent(`${PRE}

${CTX}

YOU ARE A SKEPTIC. A reviewer made the ${batch.length === 1 ? 'finding' : `${batch.length} findings`} below about the documents under review. ${batch.length === 1 ? '' : 'Check each one on its own, as if it were the only one: a verdict on one never carries over to another. '}Try to REFUTE ${batch.length === 1 ? 'it' : 'each'} from the sources: the repo at the commit, the documents, the workroom files named above, the maps in ${A.out}, and GitHub read only. Check the reviewer's evidence yourself; do not trust a map where you can read the source.
- If a ruling or decision above, above all one made today, already settles, changes or removes the finding, name it in settled_by. The finding is then refuted or narrowed.
- If the finding or the document says something is shipped, built, on main or on Internal, find the control or caller that reaches it at the commit and put it in reach. With none, it is not reachable, whatever the document says.
- If you cannot confirm the claim from the sources, answer holds=false. If it is partly right, answer holds=true and write the corrected claim, which then governs.
Return one verdict per finding, with its id exactly as given.

${batch.map(findingText).join('\n\n')}`,
    { label: `skeptic:${batch.map(f => f.id.split('.').pop()).join(',')}`, phase: 'Verify', schema: VERDICTS_SCHEMA })
))
const verdictById = {}
verdictLists.filter(Boolean).forEach(r => r.verdicts.forEach(v => { verdictById[v.id] = v }))
const checked = toCheck.filter(f => verdictById[f.id] !== undefined).map(f => ({ ...f, verdict: verdictById[f.id] }))
if (mostlyEmpty('Verify', verdictLists.filter(Boolean).length, batches.length)) return stop('Verify')
const emptySkeptic = toCheck.filter(f => checked.some(c => c.id === f.id) === false)
const held = checked.filter(f => f.verdict.holds)
const refuted = checked.filter(f => f.verdict.holds === false)
log(`Verified: ${held.length} held, ${refuted.length} refuted, ${overCap.length + emptySkeptic.length} not verified`)

// ---- Close: the completeness critic, then the scribe ----
phase('Close')
const compact = held.map(f => ({ id: f.id, severity: f.severity, lens: f.lens, title: f.title,
  claim: f.verdict.corrected_claim || f.claim, narrowed: Boolean(f.verdict.corrected_claim),
  recommendation: f.recommendation, affects: f.affects, tags: f.tags, owner_question: f.owner_question,
  confidence: f.verdict.confidence, evidence: f.verdict.evidence.slice(0, 6),
  settled_by: f.verdict.settled_by, reach: f.verdict.reach, note: f.verdict.note }))

const critic = await agent(`${PRE}

${CTX}

YOU ARE THE COMPLETENESS CRITIC. The team ${maps.length > 0 ? `mapped ${maps.length} areas (maps in ${A.out}) and ` : ''}reviewed the documents through these lenses: ${LENSES.map(l => l.key).join(', ')}. The findings that survived a skeptic are below as JSON. Your question is what the whole exercise MISSED: an area nobody mapped, a source nobody read, a requirement with no home, a risk no lens covered, a same-day ruling no finding used, a feature called shipped with no caller found, a contradiction between two surviving findings, or a surviving finding you can show is wrong. Go to the sources yourself. Return new findings only, in the reviewers' shape, the conflicts you see (finding ids and why), and the sources nobody read.

SURVIVING FINDINGS
${JSON.stringify(compact)}

WHAT THE MAPS AND REVIEWERS DID NOT READ
${JSON.stringify(maps.map(m => ({ map: m.map_path, not_read: m.not_read })).concat(lensOut.map(lo => ({ lens: lo.lens, not_read: lo.r.not_read }))))}`,
  { label: 'critic', phase: 'Close', schema: CRITIC_SCHEMA })
if (critic === null) failures.push('Close: the completeness critic came back empty')
const criticNew = critic ? critic.findings.map((f, i) => ({ ...f, id: `${A.tag}.critic-${i + 1}` })) : []

const scribe = await agent(`${PRE}

YOU ARE THE SCRIBE. Write one Markdown file: ${A.out}/90_findings.md

It records this review for the planner who will revise the documents from this file alone, and for the recheck that later tests its citations against newer code. Keep exactly this shape.

Line 1: "# Review ${A.tag}: " followed by the documents' short names.
Line 3: "Base: ${A.base} (${A.commit})" exactly, on its own line.
Then: the date ${A.date}; the size (${A.size}); the documents under review with their paths; the question; the usage reading before launch (${A.usage_reading}); whether the clone was at the commit; each document's own date and commit, with a warning to re-check line numbers where they differ from the commit.
Then these sections, in this order:
1. "Read this first": ten lines at most, the changes that matter most, with finding ids.
2. "Questions for Matthew": every finding with owner_question true, as a draft decision-sheet Q entry: the question in one line, why it is his, a suggested default marked as a suggestion, the stage by which it is needed, and the finding id. Never write one as decided.
3. "Must change": every surviving must, grouped by what it affects, each with id, the corrected claim, evidence, recommendation, the skeptic's confidence, and settled_by or reach where the skeptic gave one.
4. "Should change": the same for should.
5. "From the completeness critic": its new findings (not put to a skeptic) and its conflict notes.
6. "Not verified": the must and should findings over the skeptic cap, those whose skeptic came back empty, and the consider items. One line each with id.
7. "Refuted": one line each, with why and settled_by, so nobody raises it again.
8. "Strengths to keep", by lens.
9. "Ledger rows": one Markdown table with the columns | ID | Finding | Tags | Conf. | Evidence | Status |, one row per finding in sections 3 to 7, each row on one line. Finding is the claim in one sentence (the corrected claim where there is one). Conf. is the skeptic's confidence, or "not verified" for sections 5 and 6. Evidence keeps the path:line citations exactly as given and ends with "at ${A.commit}", so the row still names its commit once it is copied into a ledger that holds rows from other reviews. Status is "open" for sections 3 to 6 and "refuted (${A.date})" for section 7.
10. "Not read", and "Agents that came back empty": ${JSON.stringify(failures)}.

Keep every id. Do not soften, merge or drop findings; if two overlap, keep both and say so. A reviewer's title can overstate: where it and the corrected claim disagree, the corrected claim wins. Rules 3 and 8 apply to this file.

Return the file path, the "Read this first" lines, the questions for Matthew in one line each, and the count per section.

DATA (JSON)
SURVIVING: ${JSON.stringify(compact)}
CRITIC_NEW: ${JSON.stringify(criticNew)}
CRITIC_CONFLICTS: ${JSON.stringify(critic ? critic.conflicts : [])}
NOT_VERIFIED: ${JSON.stringify(overCap.concat(emptySkeptic).map(f => ({ id: f.id, severity: f.severity, title: f.title, claim: f.claim, evidence: f.evidence, tags: f.tags })))}
CONSIDER: ${JSON.stringify(consider.map(f => ({ id: f.id, title: f.title, claim: f.claim, recommendation: f.recommendation, tags: f.tags })))}
REFUTED: ${JSON.stringify(refuted.map(f => ({ id: f.id, title: f.title, why: f.verdict.note, corrected: f.verdict.corrected_claim, settled_by: f.verdict.settled_by, tags: f.tags })))}
STRENGTHS: ${JSON.stringify(lensOut.map(lo => ({ lens: lo.lens, strengths: lo.r.strengths })))}
CONTEXT: ${JSON.stringify({ head_matches: ctx.head_matches, head_seen: ctx.head_seen, doc_bases: ctx.doc_bases, predates: ctx.predates, same_day: ctx.same_day })}
NOT_READ: ${JSON.stringify((critic ? critic.unread_sources : []).concat(ctx.not_read))}`,
  { label: 'scribe', phase: 'Close', schema: SCRIBE_SCHEMA })
if (scribe === null) return stop('Close')

return {
  stopped: false,
  commit: A.commit, base: A.base, size: A.size, tag: A.tag,
  findings_file: `${A.out}/90_findings.md`,
  maps: maps.map(m => m.map_path),
  counts: { findings: all.length, checked: checked.length, held: held.length, refuted: refuted.length,
    not_verified: overCap.length + emptySkeptic.length, consider: consider.length, critic_new: criticNew.length },
  head_matches: ctx.head_matches,
  same_day: ctx.same_day,
  read_this_first: scribe.read_this_first,
  owner_questions: scribe.owner_questions,
  failures,
}
```
