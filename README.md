# Worktrunk for VS Code

Manage git worktrees with [worktrunk](https://github.com/max-sixty/worktrunk) (`wt`) from inside VS Code. Every action runs through `wt`, so your worktrunk config and lifecycle hooks apply exactly as on the command line. Every worktree also gets its own window color.

Status: early. See [plans/](plans/README.md) for what's done and what's next.

## Features

- **Worktrees view** in the Source Control sidebar: every local worktree of the open repo. Each row shows:
  - `● uncommitted`: staged, modified or untracked files in the worktree.
  - `⇡2 unpushed`: commits not yet on the branch's upstream. `⇡ never pushed`: the branch has its own commits but no upstream at all. `no upstream`: no upstream and no commits of its own yet.
  - `⇣1 to pull`: the upstream has commits you don't have.
  - `↑3 ↓1 vs main`: commits ahead of and behind the default branch.
  - Rows with uncommitted changes get a `●` badge in the git "modified" color, rows with only unpushed commits a `⇡` badge in the git "untracked" color.

  - A swatch icon in the worktree's window color (with a check mark on the current one). Uncolored worktrees, such as main by default, keep a plain icon.

  The view refreshes when worktrees are added or removed and when the window gets focus.
- **wt: Switch Worktree…**: pick a worktree, or type a branch or a worktrunk shortcut (`mr:1111`, `pr:12`, `^` for the default branch, `-` for the previous worktree). It runs `wt switch`, so hooks run, then opens the worktree. Clicking a worktree in the view does the same.
- **wt: Create Worktree…**: a new branch based on the default branch or any other branch, through `wt switch --create … --base …`. From a worktree's context menu, the base is that worktree's branch.
- **wt: Remove Worktrees…**: pick one or several worktrees (those with uncommitted changes are marked), confirm, and they are removed through `wt remove`. Merged branches are deleted too, as worktrunk does by default. Also on each worktree in the view, where several can be selected at once.
- **Status bar**: the current worktree's branch, with `●` for uncommitted changes and `⇡` for unpushed commits. Hover for details, click to switch. Hide it like any status bar item, by right-clicking the status bar.
- **wt: Merge Current Worktree…**: runs `wt merge` from a linked worktree's window after you confirm: commits any changes, squashes, rebases, fast-forwards the default branch and removes the worktree, with your hooks. The window then reopens on the main worktree.
- **Hook approvals**: worktrunk can't ask for approval of new project hook commands without a terminal, so the extension shows the commands in a dialog and re-runs with `--yes` if you approve. That approval applies to that one run. To approve for good, run `wt config approvals add` in a terminal.
- **wt: Show Log**: every `wt` call and its output, hook output included. Failures show an error with a link to it.

## Worktree colors

Every worktree gets its own window color. This used to be the separate [worktree-colors](https://github.com/noinfo/worktree-colors) extension and is now built in.

**Coming from worktree-colors:** uninstall it (while it's installed, this extension leaves colors alone and says so). Your `worktreeColors.*` settings and the generated workspace files are reused as they are, so colors don't change. Re-rolled colors are the exception: VS Code keeps each extension's stored data separate, so worktrees you re-rolled go back to their default color once. Re-roll them again if you like.

Switching or creating a worktree from this extension opens it straight through its colored workspace file, so there is no reopen. Opening a worktree as a plain folder (for example `code .`) still hops into the workspace file once, as before. This only happens when the worktree's root folder is opened; a subfolder stays as it is, uncolored.

### How colors are made

Colors are defined in **OKLCH**, a perceptual color space:

- **Hue** (0–360°) and **chroma** (within a narrow range) come from a hash of the branch name, or of the worktree path if you choose that.
- **Lightness** is one global setting.

Because OKLCH lightness is perceptual, every worktree color has the same perceived brightness and similar vibrance; only the hue really changes. VS Code only accepts hex for theme colors, so the extension converts OKLCH to sRGB hex itself. If a hue doesn't fit the sRGB gamut at your chroma, its chroma is lowered while lightness and hue stay the same.

The defaults (`lightness 0.5`, `chroma 0.065–0.085`) are muted, fit in sRGB for every hue, and give enough contrast for white title-bar text.

A worktree's color is a pure function of its branch name (or path) plus your global settings. The only exception is **Re-roll**, which saves a seed for that branch in the extension's internal storage.

### Where the colors live

VS Code has no per-window settings. User settings are shared by every window, so per-worktree colors can't go there. Instead, the extension:

1. Creates a `.code-workspace` file for the worktree in its own storage folder, outside your repo.
2. Copies the repo's shared `.vscode/settings.json` into that file and adds the computed colors on top.
3. Reopens the window through the workspace file. This happens once when you open a worktree as a plain folder (for example with `code .`).

#### Shared repo settings stay in effect

When a folder is opened through a workspace file, VS Code only reads the folder's *resource-level* settings from `.vscode/settings.json`, such as editor, formatter and language settings. It ignores *window-level* ones, such as `typescript.tsdk`, `window.*` or many extension settings. To keep all shared settings working, the extension mirrors the repo file into the workspace file:

- Every key in `.vscode/settings.json` is copied.
- The file is watched. Edits, pulls and branch switches are synced within a moment, and keys removed from the repo are removed from the workspace too.
- If the repo defines its own `workbench.colorCustomizations`, the worktree colors are layered on top.
- If `.vscode/settings.json` is temporarily invalid JSON (mid-edit), the last good copy is kept.

To change a shared setting for everyone, edit `.vscode/settings.json` in the repo as usual. `launch.json`, `tasks.json` and `extensions.json` from the repo's `.vscode` folder keep working as before. To turn mirroring off, set `worktreeColors.mirrorRepoSettings` to `false`.

#### Overriding a setting for one worktree

Change it in the worktree's workspace file, either through the **Workspace** tab of the Settings UI or with **Workspaces: Open Workspace Configuration File**. Local changes win over the repo:

- A key you add, or a mirrored key whose value you change, is kept, even when the repo's value changes later.
- To go back to the shared value, delete the key from the workspace file. The repo's value returns on the next sync.
- Colors are always managed by the extension; override them with the settings above, not in the file.

The extension rewrites the file as plain JSON, so comments you add there are lost.

### Where the workspace files are

One file per worktree, named `<worktree folder>-<8 hex chars of sha1(worktree path)>.code-workspace`, in:

| OS | Folder |
|---|---|
| macOS | `~/Library/Application Support/Code/User/globalStorage/local.worktree-colors/workspaces/` |
| Linux | `~/.config/Code/User/globalStorage/local.worktree-colors/workspaces/` |
| Windows | `%APPDATA%\Code\User\globalStorage\local.worktree-colors\workspaces\` |

(Use `Code - Insiders` instead of `Code` for Insiders.) **wt: Reveal Workspace Files**, or the link under the `worktreeColors.storage` setting, opens the folder in Finder, Explorer or your file manager. From inside a worktree window, **Workspaces: Open Workspace Configuration File** opens that worktree's file directly.

Besides `folders` and `settings`, each file has a `worktreeColors.mirrored` block. It records what was copied from the repo last time, which is how local overrides are recognized. Don't edit it.

### Housekeeping

Files of removed worktrees are deleted automatically: on every VS Code start, any workspace file whose worktree folder no longer exists is removed (`worktreeColors.autoCleanup`). **wt: Clean Up Workspace Files of Removed Worktrees** does the same on demand.

Removing a worktree from VS Code (**wt: Remove Worktrees…**) deletes its file right away. For worktrees you remove with `wt remove` in a terminal, you can add a worktrunk `post-remove` hook to your user config (`~/.config/worktrunk/config.toml`). In post-remove hooks, `{{ worktree_path }}` refers to the removed worktree:

```toml
[post-remove]
vscode-workspace = "sh ~/.config/worktrunk/remove-vscode-workspace.sh '{{ worktree_path }}'"
```

`scripts/remove-vscode-workspace.sh` (copy it to `~/.config/worktrunk/`) computes the same file name as the extension and deletes the file. For VS Code Insiders, VSCodium or a custom user-data dir, set `WORKTREE_COLORS_DIR` to the workspaces folder. If the hook's path differs from the one VS Code saw (for example through a symlink), the startup cleanup still catches the file.

### Window restore

VS Code restores the windows that were open when it quit (`"window.restoreWindows": "all"`, the default), including these workspace windows. The extension doesn't take part in that. Things that do break it:

- **Starting VS Code with a path** (`code .`, or a worktrunk hook that runs `code`): with `"all"`, only that path opens. Set `"window.restoreWindows": "preserve"` to always restore everything as well.
- **Closing windows one by one before quitting** (macOS keeps the app running without windows): there is nothing left to restore, so you get an empty window. Quit with ⌘Q while the windows are still open.
- **`window.restoreWindows` set to `one`, `folders` or `none`.**

**File › Open Recent** lists each worktree's workspace by its folder name, so you can jump straight back into a worktree.

If you'd rather not have the reopen, set `worktreeColors.autoReopen` to `false` to get a prompt instead. Or set `worktreeColors.storage` to `folderSettings` to use `.vscode/settings.json` in repos where that file isn't shared.

### Color commands (all under `wt:` in the palette)

- **Re-roll Color**: picks a new random hue and chroma for this branch (remembered).
- **Reset to Default Color**: goes back to the hash-based color.
- **Show Current Color**: shows the `oklch(...)` value.
- **Remove Colors From This Window**
- **Clean Up Workspace Files of Removed Worktrees**
- **Reveal Workspace Files**
- Color messages (what was mirrored, which keys are local overrides, errors reading the repo's settings) go to **wt: Show Log**, marked `[colors]`.

### Color settings (all user-level)

| Setting | Default | |
|---|---|---|
| `worktreeColors.lightness` | `0.5` | OKLCH L, shared by all colors |
| `worktreeColors.chromaMin` / `chromaMax` | `0.065` / `0.085` | chroma range picked by the hash |
| `worktreeColors.hashSource` | `branch` | `branch` or `path` |
| `worktreeColors.targets` | `["border", "titleBar"]` | `border`, `titleBar`, `statusBar` (bottom), `activityBar` (left/top) |
| `worktreeColors.colorMainWorktree` | `false` | also color the main checkout |
| `worktreeColors.mirrorRepoSettings` | `true` | keep the repo's `.vscode/settings.json` in sync |
| `worktreeColors.storage` | `workspaceFile` | or `folderSettings` |
| `worktreeColors.autoCleanup` | `true` | delete workspace files of removed worktrees on startup |
| `worktreeColors.autoReopen` | `true` | reopen automatically vs. ask |

`window.activeBorder` is only drawn with the custom title bar (`"window.titleBarStyle": "custom"`).

## Worktrunk settings

| Setting | Default | |
|---|---|---|
| `worktrunk.path` | empty | path to the `wt` executable; empty means `wt` on your PATH (`git-wt` on Windows) |
| `worktrunk.openIn` | `newWindow` | open worktrees in a `newWindow` or the `currentWindow` |

## Requirements

- worktrunk on your `PATH`, or set `worktrunk.path`. Tested with worktrunk 0.80.
- For `mr:` shortcuts, the GitLab CLI `glab` (for `pr:`, the GitHub CLI `gh`), as worktrunk needs them.

## Install

Download the `.vsix` from the [latest release](https://github.com/noinfo/worktrunk-vscode/releases/latest), then:

```sh
code --install-extension worktrunk-vscode-<version>.vsix
```

Or package it yourself (no build step, only the packaging): `npm run package`.

## Development

```sh
npm test          # unit tests, plain node, no dependencies
npm run package   # build the .vsix
```

## Releasing

Bump `version` in `package.json` and push to `main`. GitHub Actions runs the tests, builds the `.vsix` and, if that version has no release yet, creates release `vX.Y.Z` with the `.vsix` attached.

Creating a release on GitHub by hand, or pushing a `vX.Y.Z` tag, also works: the `.vsix` is attached to it. The tag must match the version in `package.json`, or the build fails. Every other push to `main` also builds a `.vsix`, downloadable from the workflow run's artifacts.
