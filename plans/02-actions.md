# Step 2: Create, switch and remove through `wt`

Status: not started

## Tasks

- [ ] **Switch** command (palette and sidebar): quick pick of local worktrees. Free text such as a branch name or `mr:1111` is passed straight to `wt switch`, so worktrunk resolves it.
- [ ] Open the target in a new window or the current one (setting).
- [ ] **Create** command: new branch from main, or from a branch picked from a list (`wt switch --create <name> --base <base>`).
- [ ] **Remove** command: remove one worktree (sidebar or palette), or pick several in a multi-select quick pick. Confirm first; flag worktrees with uncommitted changes. Uses `wt remove`.
- [ ] Hook output streams to the output channel. A failing command shows an error with a "Show log" button.
- [ ] Refresh the list after every action.

## Decisions

## Test notes
