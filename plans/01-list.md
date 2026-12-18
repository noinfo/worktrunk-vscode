# Step 1: Scaffold and list worktrees

Status: in progress

## Tasks

- [ ] `package.json`, `extension.js`, README, no build step.
- [ ] Find `wt` (setting `worktrunk.path`, default `wt` on PATH) and show a clear error if it is missing.
- [ ] Sidebar view "Worktrees" in the Source Control container, filled from `wt list --format json`.
- [ ] Each item shows the branch (or "detached"), marks main and current, and flags uncommitted changes and ahead/behind main.
- [ ] Refresh command, and auto refresh when `.git/worktrees` changes and when the window gets focus.
- [ ] Output channel "Worktrunk" logs every `wt` call and its output.

## Decisions

## Test notes
