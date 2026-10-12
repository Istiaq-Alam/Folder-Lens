#!/usr/bin/env bash
set -Eeuo pipefail

die() {
  printf 'Error: %s\n' "$*" >&2
  exit 1
}

command -v git >/dev/null 2>&1 || die "Git is not installed."
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || die "Run this script from inside a Git repository."

# Usage:
#   ./push.sh "Commit message"  -> stage, commit, and push
#   ./push.sh pull              -> pull latest changes (fast-forward only)
#   ./push.sh push "Message"    -> explicit push action
ACTION="push"
if (($# > 0)) && [[ "$1" == "pull" ]]; then
  ACTION="pull"
  shift
elif (($# > 0)) && [[ "$1" == "push" ]]; then
  shift
fi

if ! git remote get-url origin >/dev/null 2>&1; then
  die "No 'origin' remote is configured. Run bash.sh first or add the remote."
fi

BRANCH="$(git branch --show-current)"
[[ -n "$BRANCH" ]] || die "Could not determine the current branch. Check out a branch first."

if [[ "$ACTION" == "pull" ]]; then
  git pull --ff-only origin "$BRANCH"
  printf '\nPull completed successfully.\n'
  exit 0
fi

# If no commit message was supplied, ask interactively.
if (($# > 0)); then
  COMMIT_MESSAGE="$*"
else
  read -r -p "Commit message: " COMMIT_MESSAGE
fi
[[ -n "${COMMIT_MESSAGE//[[:space:]]/}" ]] || die "Commit message cannot be empty."

git add -A

if git diff --cached --quiet; then
  printf 'No staged changes to commit. Checking whether the branch can be pushed...\n'
else
  git commit -m "$COMMIT_MESSAGE"
fi

git push -u origin "$BRANCH"
printf '\nPush completed successfully.\n'
