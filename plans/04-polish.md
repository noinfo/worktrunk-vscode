# Step 4: Polish and package

Status: done, waiting for a test in real VS Code

## Tasks

- [x] Status bar item with the current worktree and its markers; click opens Switch.
- [x] `wt merge` command for the current worktree.
- [x] Package as `.vsix` and document install. GitHub Actions builds a `.vsix` on every push and publishes a release with it on `v*` tags (added early, on request).

## Decisions

- The view and the status bar share one `wt list` call per refresh.
- The status bar shows `●` (uncommitted) and `⇡N` (unpushed; `⇡` alone when never pushed). No setting to hide it: VS Code already lets you hide any status bar item.
- Merge only works from a linked worktree's own window, as `wt merge` merges the current branch. It uses worktrunk's defaults (squash, rebase, remove); no options in the UI yet. Afterwards the window reopens on the main worktree, since its folder is gone.

## Test notes

- Smoke test with stubbed `vscode` and real worktrunk 0.80: status bar text and tooltip for a dirty, never-pushed worktree; merge of a worktree with a commit and an uncommitted file squashed both into main, removed the worktree and reopened the main worktree.
- Not yet run inside a real VS Code window.
