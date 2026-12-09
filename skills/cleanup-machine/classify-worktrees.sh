#!/usr/bin/env bash
# Read-only. Classifies every linked git worktree of every repo under ${DEV_ROOT:-~/Developer}.
# Output, one per line: <class> <repo> <worktree> <branch> <age_days>
#   merged       clean, branch has a merged PR          -> git worktree remove
#   stale        last touched > 28 days ago             -> back up, then remove --force
#   keep-dirty   uncommitted changes, recent            -> keep
#   keep-recent  clean, recent, PR not merged           -> keep
#   in-use       a running process has its cwd inside   -> keep
#   broken       .git points to a gitdir that is gone   -> delete the folder
# Skips the worktree this script runs from.
set -uo pipefail
now=$(date +%s); self=$(git rev-parse --show-toplevel 2>/dev/null || true)
mtime() { stat -c %Y "$1" 2>/dev/null || stat -f %m "$1" 2>/dev/null || echo 0; }
busy=$(lsof -d cwd -Fn 2>/dev/null | sed -n 's/^n//p' | sort -u)
for g in $(find "${DEV_ROOT:-$HOME/Developer}" -maxdepth 4 -name .git -type d -prune 2>/dev/null); do
  repo=$(dirname "$g")
  merged=$(cd "$repo" && gh pr list --state merged --limit 1000 --json headRefName --jq '.[].headRefName' 2>/dev/null)
  git -C "$repo" worktree list --porcelain | awk '/^worktree /{w=substr($0,10)} /^branch /{b=substr($0,8); sub("refs/heads/","",b)} /^detached/{b="(detached)"} /^$/{print w"\t"b; w="";b=""}' | tail -n +2 |
  while IFS=$'\t' read -r wt br; do
    [ "$wt" = "$self" ] && continue
    [ -d "$wt" ] || continue   # git worktree prune handles these
    if grep -q "^$wt\(/\|$\)" <<<"$busy"; then echo "in-use $repo $wt $br -"; continue; fi
    dirty=$(git -C "$wt" status --porcelain 2>/dev/null | head -1)
    c=$(git -C "$wt" log -1 --format=%ct 2>/dev/null || echo 0)
    r=$(git -C "$wt" reflog -1 --date=unix --format=%gd 2>/dev/null | grep -oE '[0-9]{9,}' || echo 0)
    f=0; while IFS= read -r p; do t=$(mtime "$wt/$p"); [ "$t" -gt "$f" ] && f=$t; done < <(git -C "$wt" ls-files -m -o --exclude-standard 2>/dev/null)
    t=$(printf '%s\n' "$c" "$r" "$f" | sort -n | tail -1); age=$(( (now-t)/86400 ))
    if [ -z "$dirty" ] && [ "$br" != "(detached)" ] && grep -qxF "$br" <<<"$merged"; then cls=merged
    elif [ $age -gt 28 ]; then cls=stale
    elif [ -n "$dirty" ]; then cls=keep-dirty
    else cls=keep-recent; fi
    echo "$cls $repo $wt $br $age"
  done
done
for d in ~/.t3/worktrees/*/* ~/.codex/worktrees/*/*; do
  [ -f "$d/.git" ] || continue; gd=$(sed -n 's/^gitdir: //p' "$d/.git"); [ -d "$gd" ] || echo "broken - $d - -"
done
