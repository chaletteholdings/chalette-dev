#!/bin/bash
# usage: merge_pr.sh <PR> <issue> <method>   (verify text in $S/v/<issue>.md with @MERGE@ placeholders)
S="${TRAIN_DIR:?set TRAIN_DIR to the train scratch folder (holds terms.txt, v/, ledger.txt)}"
SCR=~/repos/chalette-dev/chalette-dev/skills/cr1-scrub/scripts/scrub_scan.py
P=$1; I=$2; M=${3:-squash}; R=chaletteholdings/cr1
cd ~/repos/cr1-canonical || exit 9
git fetch -q origin && git fetch -q origin pull/$P/head
H=$(gh api repos/$R/pulls/$P -q .head.sha); MAIN=$(git rev-parse origin/main)
# Since cr1#1238 the quick check is one Mac job ("quick check (mac, py3.12, shard 1/1)"), not three shards.
# Read the newest run of each quick-check name on the head: at least one Mac job, and every newest run green.
read NM NR <<< "$(gh api "repos/$R/commits/$H/check-runs?per_page=100" -q '[.check_runs[]|select(.name|startswith("quick check"))]|group_by(.name)|map(sort_by(.id)|last)|"\([.[]|select(.name|startswith("quick check (mac"))]|length) \([.[]|select(.conclusion!="success")]|length)"')"
[ "$NM" -ge 1 ] && [ "$NR" = 0 ] || { echo "QUICK_NOT_GREEN #$P (mac jobs=$NM, not green=$NR)"; exit 1; }
MC=$(gh api "repos/$R/actions/runs?branch=main&status=completed&per_page=10" -q '[.workflow_runs[]|select(.conclusion!="cancelled")][0]|"\(.head_sha) \(.conclusion)"')
# Red main between every-5 runs does not stop everything (cr1#1041 ruling 5): the coordinator files an
# issue, checks this PR does not touch the broken area, and re-runs with MAIN_RED_OK=1.
[ "${MC#* }" = success ] || [ "${MAIN_RED_OK:-}" = 1 ] || { echo "newest finished main run not green: $MC (file an issue; if this PR is outside the broken area, re-run with MAIN_RED_OK=1)"; exit 2; }
B=$(git merge-base $H origin/main)
if [ "$B" != "$MAIN" ]; then
  G='instruction_layer_names.py|ORCH_MIGRATION_CENSUS|MODULE_INDEX|SKILLS_INDEX|specs/INDEX|handoffs/INDEX|WORKSPACE_ACCESS.md|SCHEDULER_DISCOVERY.md|propagate_rule22'
  OV=$(comm -12 <(git diff --name-only --no-renames $B $H|sort) <(git diff --name-only --no-renames $B origin/main|sort))
  GEN=$(git diff --name-only --no-renames $B $H | grep -E "$G")
  if [ -n "$(git diff --name-only --no-renames $B origin/main | grep -E "$G")" ] && [ -n "$(git diff --name-only --diff-filter=A --no-renames $B $H)" ]; then GEN="$GEN main-regen+new-files"; fi
  NEWSK=$(git diff --name-only --diff-filter=A --no-renames $B $H | grep '^command-room/skills/')
  [ -z "$OV$GEN$NEWSK" ] || { echo "#$P needs update: overlap=[$OV] gen=[$GEN] newskill=[$NEWSK]"; exit 3; }
  echo "#$P not on tip but no overlap; ok"
fi
git diff $B..$H | grep -E '^\+' | grep -v '^+++' > "$S/a.txt"; git log --format=%B $B..$H >> "$S/a.txt"
PYTHONUTF8=1 python $SCR scan --terms "$S/terms.txt" "$S/a.txt" || { echo "#$P scrub hit"; exit 4; }
OUT=$(gh api -X PUT repos/$R/pulls/$P/merge -f merge_method=$M -f sha=$H -q .sha) || { echo "#$P merge refused"; exit 5; }
# A person's test is owed only on a critical fix (owner ruling 2026-11-06, ISSUES.md section 7),
# and on the owner's own feedback, which closes on his look, not on merge (owner ruling 2026-12-02).
# Read the labels once, from the issue, never guess: critical gets the verify text and needs UAT; owner
# feedback gets a "Please look at it" comment, needs UAT and the owner as assignee; anything else
# closes on the builder's verification with a one-line comment. If the labels cannot be read, the
# issue is left open: a failed read must never fall through to the close.
LB=$(gh api repos/$R/issues/$I/labels -q '.[].name') || {
  echo "#$P merged as ${OUT:0:8}, but #$I labels could not be read: left open, decide it by hand"
  echo "$(date +%H:%M) MERGED #$P (#$I) -> ${OUT:0:8} ($M), labels unreadable, #$I left open" >> "$S/ledger.txt"; exit 7; }
has() { printf '%s\n' "$LB" | grep -qxF -e "$@"; }
if has critical; then
  sed "s/@MERGE@/${OUT:0:8}/g; s/@PR@/$P/g" "$S/v/$I.md" > "$S/vv.md"
  PYTHONUTF8=1 python $SCR scan --terms "$S/terms.txt" "$S/vv.md" >/dev/null || { echo "verify text scrub hit, not posted"; exit 6; }
  gh api repos/$R/issues/$I/comments -F body=@"$S/vv.md" -q .html_url
  gh api repos/$R/issues/$I/labels -f 'labels[]=needs UAT' -q '[.[].name]|join(",")'
  if has 'owner feedback'; then
    gh api repos/$R/issues/$I/assignees -f 'assignees[]=chaletteholdings' -q '[.assignees[].login]|join(",")'
  fi
elif has 'owner feedback'; then
  if [ -f "$S/v/$I.md" ]; then
    sed "s/@MERGE@/${OUT:0:8}/g; s/@PR@/$P/g" "$S/v/$I.md" > "$S/vv.md"
  else
    T=$(gh api repos/$R/pulls/$P -q .title)
    printf '%s\n' "**Please look at it.** Merged in #$P as ${OUT:0:8}: $T. Look at it the way the steps above describe. This is your own feedback, so it stays open until you say it is right (owner ruling 2026-12-02). It reaches your seat with the next release." > "$S/vv.md"
  fi
  PYTHONUTF8=1 python $SCR scan --terms "$S/terms.txt" "$S/vv.md" >/dev/null || { echo "look text scrub hit, not posted"; exit 6; }
  gh api repos/$R/issues/$I/comments -F body=@"$S/vv.md" -q .html_url
  gh api repos/$R/issues/$I/labels -f 'labels[]=needs UAT' -q '[.[].name]|join(",")'
  gh api repos/$R/issues/$I/assignees -f 'assignees[]=chaletteholdings' -q '[.assignees[].login]|join(",")'
else
  gh api repos/$R/issues/$I/comments -f body="Closed on merge: not critical (ISSUES.md section 7, owner ruling 2026-11-06). Merged in #$P as ${OUT:0:8} on the builder's verification. Refile from use with *report this* if it comes back." -q .html_url
  gh api -X PATCH repos/$R/issues/$I -f state=closed -f state_reason=completed -q .state
fi
echo "$(date +%H:%M) MERGED #$P (#$I) -> ${OUT:0:8} ($M)" >> "$S/ledger.txt"; echo "MERGED #$P -> $OUT"
