#!/usr/bin/env bash
# Deletes finished local branches in every repo under ${DEV_ROOT:-~/Developer}. DRY_RUN=1 only lists them.
# Finished = merged into the default branch, has a merged/closed PR, or upstream is [gone].
# Never touches: the default branch, branches checked out in any worktree, branches with an open PR.
# Each deletion is logged first to ~/deleted-branches-<date>.txt as "<repo> <branch> <sha> <reason>";
# restore with: git -C <repo> branch <branch> <sha>
set -uo pipefail
log=~/deleted-branches-$(date +%F).txt
for g in $(find "${DEV_ROOT:-$HOME/Developer}" -maxdepth 4 -name .git -type d -prune 2>/dev/null); do
  repo=$(dirname "$g"); cd "$repo" || continue
  git fetch --prune -q 2>/dev/null
  def=$(git symbolic-ref -q --short refs/remotes/origin/HEAD 2>/dev/null | sed 's#^origin/##'); def=${def:-main}
  inwt=$(git worktree list --porcelain | sed -n 's#^branch refs/heads/##p')
  prs=$(gh pr list --state all --limit 1000 --json headRefName,state --jq '.[]|.headRefName+" "+.state' 2>/dev/null)
  mergedref=$(git branch --format='%(refname:short)' --merged "origin/$def" 2>/dev/null)
  gone=$(git for-each-ref --format='%(refname:short) %(upstream:track)' refs/heads | awk '$2=="[gone]"{print $1}')
  git for-each-ref --format='%(refname:short) %(objectname:short)' refs/heads | while read -r b sha; do
    [ "$b" = "$def" ] && continue; grep -qxF "$b" <<<"$inwt" && continue
    st=$(awk -v b="$b" '$1==b{print $2}' <<<"$prs" | sort -u | tr '\n' ,)
    [[ "$st" == *OPEN* ]] && continue
    why=""; grep -qxF "$b" <<<"$mergedref" && why="merged-into-$def"
    [ -z "$why" ] && [[ "$st" == *MERGED* || "$st" == *CLOSED* ]] && why="pr:${st%,}"
    [ -z "$why" ] && grep -qxF "$b" <<<"$gone" && why="upstream-gone"
    [ -z "$why" ] && continue
    if [ "${DRY_RUN:-0}" = 1 ]; then echo "$repo $b $sha $why"; continue; fi
    echo "$repo $b $sha $why" >> "$log"
    git branch -D -q "$b" 2>/dev/null || echo "FAILED $repo $b (stale .git/config.lock? see SKILL.md)"
  done
done
[ "${DRY_RUN:-0}" = 1 ] || echo "log: $log"
