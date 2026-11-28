# Proposal: Claude runs UAT for a team member

Status: **proposal from Erick, Matthew to confirm and fold into cr1-test.** Nothing here is a ruling. Where it disagrees with cr1-test or an owner ruling, cr1-test and the ruling stand until Matthew decides.

## Why

There are about 140 open `needs UAT` issues on cr1. On 2026-11-27 Erick had Claude run the acceptance tests itself: it opened the Hub in a browser, typed and pressed as Erick would, pressed Update now, checked the book's own records, and posted the results to GitHub. The aim is to move the test pile with Erick's time spent only where a person's judgment is needed, and to hand failures back to the build ready to fix.

What that first day produced:

- cr1#1869 and cr1#1875: partial passes, left open with the evidence.
- cr1#1905 and cr1#1906: two new bugs found while testing, filed at once.
- A second, fresh chat then ran the same process from memory alone (cr1#1852, #1862, #1869). It held the privacy ticket for Erick, left the partial alone, and cleaned up its test data. It also asked before closing a clean pass, cited a "no test required" rule, and kept its write-up in a temporary file. The rules below were tightened after that.

## The proposed rules

**1. Erick's sign-off is needed for two kinds of ticket only.**

- **Anything that goes outward:** email, chases, sent drafts, calendar invites, anything a client or contact would see. **Privacy counts as outward:** hidden or off-limits names, name screens, personal ties. Claude never writes a hidden name into a real book to test; it finds an existing case without changing anything, or asks.
- **Partial passes:** the core fix works but something nearby is off. Claude posts what passed and what did not, and leaves the issue open.

**2. Every other ticket that fully passes, Claude closes**, critical ones included, when all of these hold: the steps were run on the shipped version, the expected result was seen, the book itself was checked where the fix writes data (the page alone can be wrong; cr1#1906 is an example), and nothing new broke. The evidence is posted in the issue, never kept only in a local file.

**3. A clear failure** (the original bug still reproduces) goes back to build with the steps, the version and what was seen.

**4. New bugs found while testing** are filed at once, linked to the issue under test, with no client, personal or money details.

**5. Test data on a real folder** is named "... (delete me)", announced before it is written, removed after, and leftovers are listed for cleanup. Nothing outward is ever sent by a test. Update now may be pressed freely during a test, with one line saying so.

**6. One review list per session** for Erick: each issue that needs him on one line, with what was found and what he must decide.

## Where this disagrees with cr1-test today

| # | cr1-test now | This proposal | Suggested way to fold it in |
|---|---|---|---|
| 1 | A team member never closes; a pass gets `ready to close` and Matthew signs off (2026-10-26, cr1#448). | Claude closes a full pass that is not outward or privacy. | Matthew's call. Option: keep sign-off for everything, and let Claude's check in section 6 pre-read each pass so "close all that hold" is one word. |
| 2 | Only `critical` with `needs UAT` is owed a test; the rest close on the builder's verification (2026-11-06). | Tests any `needs UAT` issue Erick asks about. | Keep the 2026-11-06 rule for what is owed. This proposal only covers who closes after a test has run. |
| 3 | A pass is 3 of 3 runs, each in a fresh chat, with the test-log prompt after every run. | One run per check, with the book checked directly. | Adopt cr1-test's 3 runs and test log; keep the book check as an extra criterion. |
| 4 | A tester claims an issue by assigning it to themselves. | Not done. | Adopt as written. |
| 5 | Results are scrubbed with cr1-scrub and posted in the fixed Pass / Fail shape. | Free-form comments. | Adopt the fixed shapes; add "Tested by Claude for Erick". |
| 6 | Labels: `needs UAT`, `ready to close`, `blocked`. | Added on cr1: `needs-erick`, `uat-passed`, `uat-failed`, `uat-blocked`, `found-in-uat`. | `uat-passed` and `uat-blocked` duplicate `ready to close` and `blocked`; delete them. Keep `needs-erick` and `found-in-uat` only if useful; `uat-failed` can go if a fail just removes `needs UAT` as now. |

## Questions for Matthew

1. May Claude, testing for a team member, close a full pass that is not outward or privacy, or does every pass still come to you?
2. Which of the five new labels should stay?
3. Is "privacy counts as outward" the right line for what always needs a person?
4. Should the book check (reading the book's own records, not only the page) become a pass criterion in cr1-test for any fix that writes data?

No client, personal or money information.
