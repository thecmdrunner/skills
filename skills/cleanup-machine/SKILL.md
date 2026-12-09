---
name: cleanup-machine
description: Free disk space on a dev machine (Linux or macOS). Clears dev caches, node_modules, build output, Trash, stale or broken git worktrees and finished local branches, backing up anything that could be lost. Use for "free up disk", "disk full", "clean up the machine", or /cleanup-machine.
---

# Cleanup machine

The user has approved every step below. Run them all without asking. Ask before anything in the last section.

## Rules for every step

- **Delete with `/bin/rm`.** The shell aliases `rm` to `trash`, so a plain `rm` only moves files to Trash and frees nothing.
- **Worktrees come from `git worktree list`**, run in every repo under the projects root (`$DEV_ROOT`, default `~/Developer`). They live in `~/.t3/worktrees`, `~/.codex/worktrees`, `<repo>/.claude/worktrees` and sometimes beside the repo in `~/Developer`. A folder there that is not a worktree (like `browser-data`, an automation Chrome profile) is not yours to delete.
- **Skip anything in use.** [`classify-worktrees.sh`](classify-worktrees.sh) marks a worktree `in-use` when a running process has its working directory there, usually another agent thread. Leave its files alone, node_modules included, and skip the worktree you are running in.
- **Back up before you destroy.** Anything with no copy elsewhere gets saved first: stashes, the branch log, tarballs of nested repos.
- Measure free space (`df -h /`) before and after each step. The report gives the numbers.

## Steps

1. **Survey.** `df -h /`, then `du -sh` on `~/.cache/*`, `~/.bun/install/cache`, `~/.npm`, `~/.local/share/pnpm`, the Trash, `~/.t3/*`, `~/.codex/*` and `~/Developer`. A `du` over all of `~` can take minutes, so give it a long timeout. If the totals don't add up to what `df` shows used, run `sudo du -xh --max-depth=1 /`. Docker images sit in `/var/lib/containerd`, not `/var/lib/docker`.
2. **Regenerable files.** Delete:
   - every `node_modules` (`find <roots> ~/Developer -type d -name node_modules -prune`) in worktrees and in all of `~/Developer`, except under `in-use` worktrees
   - every `.next` and `.turbo` in worktrees. Keep `.vercel`, which links the project to Vercel, and `dist`, which may be committed.
   - `~/.bun/install/cache` (`bun pm cache rm` does nothing outside a project), `~/.cache/pnpm`, and the npm cache (`npm cache clean --force`).
3. **Empty Trash.** Linux: delete `~/.local/share/Trash/{files,info,expunged}`, then recreate `files` and `info`. macOS: delete the contents of `~/.Trash`.
4. **Broken worktrees.** Run `git worktree prune` in every repo. Delete each folder that `classify-worktrees.sh` marks `broken`.
5. **Finished and stale worktrees.** Run `classify-worktrees.sh > <scratch>/wt.txt` (read-only; the header lists the classes). Then:
   - `merged`: `git -C <repo> worktree remove <path>`.
   - `stale` (last touched more than 4 weeks ago, judged by last commit, newest reflog entry and changed-file times, never folder times): first back up, then `git -C <repo> worktree remove --force <path>`.
     - **Nested repos.** `git stash -u` skips an untracked folder that has its own `.git` (it only prints `Ignoring path <dir>/`), and the forced removal then deletes that folder for good. This lost `pro-stack-banking` once. For each `??` entry in `git status --porcelain` that contains a `.git`, run `tar --exclude=node_modules -czf ~/cleanup-backups/<date>/<worktree>-<dir>.tgz <dir>` from the worktree.
     - **Everything else uncommitted:** `git stash push -u -m "cleanup-backup <worktree> <branch>"`. Stashes live in the main repo and outlast the worktree. Check the count with `git stash list | grep cleanup-backup`.
   - `keep-dirty`, `keep-recent`, `in-use`: leave them.
6. **Finished branches** (local only). Run `DRY_RUN=1 delete-branches.sh` to see the list, then [`delete-branches.sh`](delete-branches.sh). It deletes branches merged into the default branch, with a merged or closed PR, or with a `[gone]` upstream, and logs each one to `~/deleted-branches-<date>.txt` first. It never touches the default branch, branches checked out in a worktree, or branches with an open PR.
   - On `could not lock config file .git/config`, look for an old, empty `.git/config.lock`. If no git process is using it, delete it, rerun, then remove the `branch.<name>` config sections of branches that no longer exist.
7. **Run `pnpm store prune`.** pnpm hardlinks packages from its store into node_modules, so deleting node_modules frees almost nothing until the store is pruned.

The run is done when every step has run and been checked: each target is gone, each backup exists, and free space has been re-measured.

## Report

Free space before and after, and what each step freed. Every backup location: stash labels and their repos, the branch log, tarballs. What you kept and why: worktrees with unmerged work, in-use worktrees, branches with no PR. The biggest items left, sorted by size, each with whether it is safe to delete.

## Ask first

- The whole pnpm store. Global pnpm installs depend on it.
- Docker images, volumes and build cache. Never one a container uses, running or stopped.
- `~/.cache/uv`, `~/.cache/ms-playwright`, `~/.cache/google-chrome`, `~/.codex/packages`, `~/.t3/scratch`, `~/.vscode-server`, `/var/log`, the journal.
- Old app installs or backups you find on the way (`~/*.old`, `~/*backup*.tgz`, `/var/lib/<app>`).
- Remote branches. Deleting them affects everyone with access to the repo.
- Worktrees younger than 4 weeks that have unmerged work.
