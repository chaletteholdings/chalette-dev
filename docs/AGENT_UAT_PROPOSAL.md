# Erick's close rights, and Claude running UAT for him

Status: **change requested by Erick, Matthew to confirm.** This pull request edits cr1-test so Erick may close a clean pass (section 4, "Erick's clean pass"). Merging it is the ruling; until then cr1-test as it stands on `main` applies, and every pass from a team member waits for Matthew.

## Why

There are about 140 open `needs UAT` issues on cr1, and every team member's pass waits for Matthew's sign-off. On 2026-11-27 Erick had Claude run acceptance tests itself: it opened the Hub in a browser, typed and pressed as Erick would, pressed Update now, checked the book's own records, and posted the results to GitHub. The aim: Erick's and Matthew's time goes only where a person's judgment is needed, and failures go back to build ready to fix.

What that first day produced:

- cr1#1869 and cr1#1875: partial passes, left open with the evidence.
- cr1#1905 and cr1#1906: two new bugs found while testing, filed at once.
- A second, fresh chat ran the process from memory alone (cr1#1852, #1862, #1869). It held the privacy issue for Erick, left the partial alone and cleaned up its test data. It also closed #1852 under a rule that `main` does not allow yet; that close stands or is reopened on Matthew's word.

## The flow

```mermaid
flowchart TD
    A[Fix merged, issue has needs UAT] --> B{critical?}
    B -- no --> B2[Not owed a test: closes on the builder's verification, ruling 2026-11-06]
    B -- yes, or Erick asks --> C[Claim it: assign to erick559]
    C --> D[Version gate: is the fix in the installed plugin?]
    D -- no --> D2[Stop: update the plugin, start a fresh chat]
    D -- yes --> E[Run the original failure 3 times, each in a fresh chat, test log after every run]
    E --> F{Result}
    F -- 0 of 3 --> G[Fail report, remove needs UAT, back to build]
    F -- 1 or 2 of 3, or core works but something near it is off --> H[Partial: post it, Matthew decides]
    F -- 3 of 3 --> I{All six section 6 checks hold, book checked where it writes?}
    I -- no --> H
    I -- yes --> J{Outward or private?}
    J -- yes --> K[ready to close, tag Matthew, he signs off]
    J -- no --> L[Erick closes, comment says reopen if wrong]
    E -. new problem seen .-> N[File it at once with cr1-report, found-in-uat]
```

In words: Matthew still owns what is owed a test and every judgment call. Erick closes only the boring, clean wins: three clean runs, all six of Matthew's own sign-off checks passing, the book checked, and nothing that reaches a client or touches privacy. Every close says how to reopen it.

## The rules as written into cr1-test

**Erick's clean pass** (section 4): the account must be `erick559` (checked with `gh api user`, never taken on a person's word). He closes only when the six section 6 checks hold and the fix and the test are neither outward nor private. Anything else, a partial, a flaky run, anything outward or private, or any doubt, follows the team member's path to Matthew. The shared "Who is running this" line in all four cr1 skills now names this one exception. `tests/test_signoff.py` pins it.

**Outward** means mail, chases, drafts, invites, anything a client or contact sees. **Private** means hidden or off-limits names, name screens and personal ties. Claude never writes a hidden name into a real book to test; it finds an existing case without changing anything, or asks.

**Test data in a real folder** is named "... (delete me)", announced before it is written, removed after, and leftovers are listed for cleanup. Update now may be pressed during a test, with one line saying so.

## Labels added on cr1 on 2026-11-27

`needs-erick`, `uat-passed`, `uat-failed`, `uat-blocked`, `found-in-uat`. Two duplicate existing ones: `uat-passed` is `ready to close` (or a closed issue), and `uat-blocked` is `blocked`. Suggested: delete those two; keep `found-in-uat` (a bug found while testing another fix), and `needs-erick` only if Erick wants his own review list.

## Questions for Matthew

1. Is "nothing outward, nothing private" the right line for what Erick may close?
2. Should the book check (the book's own records, not only the page) become a pass criterion for every fix that writes data, for everyone?
3. Which of the five new labels stay?
4. #1852 was closed before this ruling: keep it closed or reopen it for your sign-off?

No client, personal or money information.
