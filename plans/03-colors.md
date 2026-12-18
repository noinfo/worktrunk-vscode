# Step 3: Bring in the colors from worktree-colors

Status: done, waiting for a test in real VS Code

## Tasks

- [x] Move the OKLCH coloring, `.code-workspace` generation, repo settings mirroring and cleanup from worktree-colors.
- [x] Switching opens the worktree's workspace file directly, so there is no reopen after opening a folder.
- [x] Keep existing workspace files, storage location and settings, so colors don't change for current users of worktree-colors. Re-roll seeds could not be carried over (see decisions).
- [x] Removing a worktree also deletes its workspace file (no separate post-remove hook needed).
- [x] Note in the README that worktree-colors should be uninstalled.
- [x] Show each worktree's color in the Worktrees view (Fabian's request): a swatch icon, with a check mark for the current worktree.

## Decisions

- The code moved almost unchanged into `colors.js`; `extension.js` only calls `uriToOpen(root)` before opening and `forget(root)` after removing.
- Settings keep their `worktreeColors.*` names, so existing user settings apply as they are.
- Workspace files stay in worktree-colors' storage folder (`globalStorage/local.worktree-colors/workspaces`), found next to this extension's own storage folder. Existing files keep working and so does the post-remove hook script, now in `scripts/`.
- Re-roll seeds lived in worktree-colors' `globalState`, which other extensions cannot read. Re-rolled worktrees go back to their hash color once; documented in the README.
- Commands moved to `worktrunk.colors.*` ids under the `wt` palette category, so they don't clash if both extensions are installed.
- If worktree-colors is still installed, this extension shows a warning and leaves colors alone, so the two don't fight over the same files.
- Tree items can't take an arbitrary color (only theme color ids), so the swatch is a small SVG per color, written to this extension's own storage (`icons/<hex>.svg`). Re-roll and reset refresh the view.
- Windows opened from a workspace file always show the worktree as a root folder node in the Explorer (VS Code behaviour, same as worktree-colors after its reopen). Hiding it would need plain folder windows with colors in the repo's `.vscode/settings.json`, which Fabian ruled out. Kept as is (2026-12-18).
- Activation is now `onStartupFinished`, as coloring needs to run in every window.

## Test notes

- Unit tests: workspace file naming matches `scripts/remove-vscode-workspace.sh`, colors are deterministic hex, settings mirroring keeps local overrides and puts colors on top.
- Smoke test with stubbed `vscode` and real worktrunk 0.80: switching to a linked worktree writes its workspace file and opens that file; switching to main (not colored by default) opens the folder; removing the worktree deletes its workspace file.
- Swatch icons: smoke test generates the expected SVG for a colored current worktree and a colored detached one, and keeps the plain icon for main. Not checked visually.
- Not yet run inside a real VS Code window, and not yet tested side by side with worktree-colors installed.
