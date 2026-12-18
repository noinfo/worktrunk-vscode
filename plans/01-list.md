# Step 1: Scaffold and list worktrees

Status: done, waiting for a test in real VS Code

## Tasks

- [x] `package.json`, `extension.js`, README, no build step.
- [x] Find `wt` (setting `worktrunk.path`, default `wt` on PATH) and show a clear error if it is missing.
- [x] Sidebar view "Worktrees" in the Source Control container, filled from `wt list --format json`.
- [x] Each item shows the branch (or "detached"), marks main and current, and flags uncommitted changes and ahead/behind main.
- [x] Tell uncommitted changes apart from unpushed commits (Fabian's request after first test): `● uncommitted`, `⇡N unpushed`, `⇡ never pushed`, `no upstream`, `⇣N to pull`, plus a colored badge.
- [x] Refresh command, and auto refresh when `.git/worktrees` changes and when the window gets focus.
- [x] Output channel "Worktrunk" logs every `wt` call and its output.

## Decisions

- Pure parsing lives in `worktrees.js` (no `vscode` import) so it runs under `node --test`.
- `wt list --format json` is schema 2 in worktrunk 0.80: fields live under `worktree` (`path`, `main`, `current`, `changes`) and `default_branch` (`ahead`, `behind`). Older docs online show a flatter shape; we follow 0.80.
- Rows without `worktree.path` (branches without a worktree) are skipped.
- The view sits in the Source Control container.
- Only the first workspace folder is used (marked as a shortcut in the code).
- Unpushed comes from `upstream.ahead` in `wt list` JSON. Without an `upstream`, a branch with commits ahead of the default branch counts as "never pushed"; one with no commits of its own shows `no upstream` (Fabian's request).
- Badges use a FileDecorationProvider on a private `worktrunk:` URI scheme, so git's own file decorations don't mix in. Uncommitted wins the color, as it is the easier thing to lose.
- Refresh: file watcher on `<git common dir>/worktrees/*` plus window focus.

## Test notes

- Unit tests: `npm test` with a fixture taken from real `wt list --format json --branches` output (main, linked worktree with a commit and a dirty file, detached worktree, branch without worktree). Passing.
- Markers checked against real worktrunk 0.80 with a local bare remote: never-pushed branch with a dirty file, pushed branch with 2 local commits, detached worktree, main. Unit test covers unpushed, to pull, in sync and fresh branches.
- Smoke test with a stubbed `vscode` module against real worktrunk 0.80: list, labels, icons and the missing-`wt` error all behave. Not yet run inside a real VS Code window (VS Code can't be downloaded in the build environment).
