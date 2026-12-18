# Step 2: Create, switch and remove through `wt`

Status: done, waiting for a test in real VS Code

## Tasks

- [x] **Switch** command (palette and sidebar): quick pick of local worktrees. Free text such as a branch name or `mr:1111` is passed straight to `wt switch`, so worktrunk resolves it.
- [x] Open the target in a new window or the current one (setting).
- [x] **Create** command: new branch from main, or from a branch picked from a list (`wt switch --create <name> --base <base>`).
- [x] **Remove** command: remove one worktree (sidebar or palette), or pick several in a multi-select quick pick. Confirm first; flag worktrees with uncommitted changes. Uses `wt remove`.
- [x] Hook output streams to the output channel. A failing command shows an error with a "Show log" button.
- [x] Refresh the list after every action.

## Decisions

- Every action calls `wt switch … --no-cd --format json` and opens the `path` from its JSON output. Switching to an existing worktree also goes through `wt switch`, so post-switch hooks run.
- `wt` runs with stdin closed, so it can never hang on a prompt. When it reports "Cannot prompt for approval", the extension shows the commands in a modal and re-runs with `--yes` only if you approve. That approval is for one run; permanent approval stays with `wt config approvals add`.
- Remove uses `--foreground` so errors can be reported and the list refreshed. `--force` is only passed when you confirmed losing uncommitted changes. Main and the current worktree are never offered for removal.
- Free text in the Switch picker goes straight to `wt switch`, so all worktrunk shortcuts work (`mr:`, `pr:`, `^`, `-`, paths, MR/PR URLs).
- Clicking a worktree in the view switches to it. Multi-select in the view removes several at once.
- Command palette category is `wt` (like the CLI), so commands read `wt: Switch Worktree…` and `wt sw` finds them (Fabian's request).

## Test notes

- Smoke test with a stubbed `vscode` module against real worktrunk 0.80, in a repo with a project pre-start hook: switch via picker, switch via free text, approve and decline hook approval, create from another branch, remove two worktrees at once (one dirty, forced after confirmation). All behaved as intended.
- `mr:1111` without `glab` installed gives a clear error ("GitLab CLI (glab) not installed"). Not tested against a real GitLab MR.
- A failing pre-start hook leaves the new worktree in place (worktrunk behaviour); the extension shows the error and the list refreshes, so it appears.
- Not yet run inside a real VS Code window.
