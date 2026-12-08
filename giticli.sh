#!/usr/bin/env bash
set -Eeuo pipefail

# GitHub first-time setup helper.
# Run this from the root of the project you want to publish.

die() {
  printf 'Error: %s\n' "$*" >&2
  exit 1
}

command -v git >/dev/null 2>&1 || die "Git is not installed. Install it first (e.g. sudo apt install git)."

PROJECT_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
cd "$PROJECT_ROOT"

# Once initialized, allow this same script to perform common Git operations.
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  printf "\n \n"
  figlet -f 'ANSI-Shadow.flf' Git*CLI -c | /usr/games/lolcat
  printf 'Project folder: %s\n\n' "$PROJECT_ROOT"
  printf '1) Push changes\n'
  printf '2) Pull latest changes\n'
  printf '3) Run initial setup / repair remote\n'
  read -r -p "Choose an option [1-3]: " ACTION
  case "$ACTION" in
    1)
      read -r -p "Commit message: " COMMIT_MESSAGE
      [[ -n "${COMMIT_MESSAGE//[[:space:]]/}" ]] || die "Commit message cannot be empty."
      git add -A
      if git diff --cached --quiet; then
        printf 'No new changes to commit. Attempting to push the current branch.\n'
      else
        git commit -m "$COMMIT_MESSAGE"
      fi
      BRANCH="$(git branch --show-current)"
      [[ -n "$BRANCH" ]] || die "Could not determine the current branch."
      git push -u origin "$BRANCH"
      printf '\nPush completed successfully.\n'
      exit 0
      ;;
    2)
      BRANCH="$(git branch --show-current)"
      [[ -n "$BRANCH" ]] || die "Could not determine the current branch."
      git remote get-url origin >/dev/null 2>&1 || die "No 'origin' remote is configured."
      printf 'Pulling latest changes for branch %s...\n' "$BRANCH"
      git pull --ff-only origin "$BRANCH"
      printf '\nPull completed successfully.\n'
      exit 0
      ;;
    3)
      printf 'Continuing with setup / repair.\n\n'
      ;;
    *)
      die "Invalid choice. Run the script again and choose 1, 2, or 3."
      ;;
  esac
fi

printf '\n=== Git project setup ===\n'
printf 'Project folder: %s\n\n' "$PROJECT_ROOT"

if [[ -e .git ]] && ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  die "A .git path exists but Git cannot use it. Check it before continuing."
fi

git init
git branch -M main

read -r -p "GitHub repository URL (HTTPS or SSH): " REPO_URL
[[ -n "${REPO_URL//[[:space:]]/}" ]] || die "Repository URL cannot be empty."

# Basic guard against accidental placeholder URLs.
if [[ "$REPO_URL" == *"YOUR_USERNAME"* || "$REPO_URL" == *"YOUR_REPOSITORY"* ]]; then
  die "Replace the example username/repository with your real GitHub repository URL."
fi

if git remote get-url origin >/dev/null 2>&1; then
  CURRENT_URL="$(git remote get-url origin)"
  printf 'Remote origin already exists: %s\n' "$CURRENT_URL"
  read -r -p "Replace origin with the URL you entered? [y/N]: " REPLACE_REMOTE
  if [[ "$REPLACE_REMOTE" =~ ^([yY]|[yY][eE][sS])$ ]]; then
    git remote set-url origin "$REPO_URL"
  else
    printf 'Keeping existing origin. The URL you entered was not applied.\n'
  fi
else
  git remote add origin "$REPO_URL"
fi

if ! git config user.name >/dev/null 2>&1; then
  read -r -p "Git author name: " GIT_NAME
  [[ -n "${GIT_NAME//[[:space:]]/}" ]] || die "Git author name cannot be empty."
  git config --global user.name "$GIT_NAME"
fi

if ! git config user.email >/dev/null 2>&1; then
  read -r -p "Git author email: " GIT_EMAIL
  [[ -n "${GIT_EMAIL//[[:space:]]/}" ]] || die "Git author email cannot be empty."
  git config --global user.email "$GIT_EMAIL"
fi

if [[ ! -e .gitignore ]]; then
  cat > .gitignore <<'GITIGNORE'
# Secrets and environment files
.env
.env.*
!.env.example
!.env.*.example

# Dependencies
node_modules/
vendor/

# Build output and caches
dist/
build/
.next/
.nuxt/
.cache/
coverage/

# Logs and temporary files
*.log
npm-debug.log*
yarn-debug.log*
pnpm-debug.log*
tmp/
temp/

# Operating system and editor files
.DS_Store
Thumbs.db
.idea/
.vscode/

# Python
__pycache__/
*.py[cod]
.venv/
venv/

# Private keys and certificates
*.pem
*.key

# Local database files (remove these rules if you intentionally version them)
*.sqlite
*.sqlite3
GITIGNORE
  printf 'Created .gitignore\n'
else
  printf 'Keeping existing .gitignore (not overwritten).\n'
fi

if [[ ! -e push.sh ]]; then
  cat > push.sh <<'PUSH_SCRIPT'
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
PUSH_SCRIPT
  chmod +x push.sh
  printf 'Created push.sh and made it executable\n'
else
  printf 'Keeping existing push.sh (not overwritten).\n'
  if [[ ! -x push.sh ]]; then
    chmod +x push.sh
    printf 'Made existing push.sh executable\n'
  fi
fi

printf '\nReview files before uploading. In particular, make sure no passwords, API keys, tokens, or private files are included.\n'
git status --short

read -r -p "First commit message: " FIRST_COMMIT
[[ -n "${FIRST_COMMIT//[[:space:]]/}" ]] || die "Commit message cannot be empty."

git add -A

if git diff --cached --quiet; then
  printf 'No new files to commit. Checking for an existing commit...\n'
  git rev-parse --verify HEAD >/dev/null 2>&1 || die "There are no files to commit and no existing commit."
else
  git commit -m "$FIRST_COMMIT"
fi

printf '\nPushing branch main to origin...\n'
git push -u origin main

printf '\nSetup complete!\n'
printf 'Future updates: ./push.sh "Describe your changes"\n'
