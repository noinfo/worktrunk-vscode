# Worktrunk for VS Code

Manage git worktrees with [worktrunk](https://github.com/max-sixty/worktrunk) (`wt`) from inside VS Code. Every action runs through `wt`, so your worktrunk config and lifecycle hooks apply exactly as on the command line.

Status: early. See [plans/](plans/README.md) for what's done and what's next.

## Features

- **Worktrees view** in the Source Control sidebar: every local worktree of the open repo, with main and current marked, commits ahead/behind the default branch, and uncommitted changes. It refreshes when worktrees are added or removed and when the window gets focus.
- **Worktrunk: Switch Worktree…**: pick a worktree, or type a branch or a worktrunk shortcut (`mr:1111`, `pr:12`, `^` for the default branch, `-` for the previous worktree). It runs `wt switch`, so hooks run, then opens the worktree. Clicking a worktree in the view does the same.
- **Worktrunk: Create Worktree…**: a new branch based on the default branch or any other branch, through `wt switch --create … --base …`. From a worktree's context menu, the base is that worktree's branch.
- **Worktrunk: Remove Worktrees…**: pick one or several worktrees (those with uncommitted changes are marked), confirm, and they are removed through `wt remove`. Merged branches are deleted too, as worktrunk does by default. Also on each worktree in the view, where several can be selected at once.
- **Hook approvals**: worktrunk can't ask for approval of new project hook commands without a terminal, so the extension shows the commands in a dialog and re-runs with `--yes` if you approve. That approval applies to that one run. To approve for good, run `wt config approvals add` in a terminal.
- **Worktrunk: Show Log**: every `wt` call and its output, hook output included. Failures show an error with a link to it.

## Settings

| Setting | Default | |
|---|---|---|
| `worktrunk.path` | `wt` | path to the `wt` executable |
| `worktrunk.openIn` | `newWindow` | open worktrees in a `newWindow` or the `currentWindow` |

## Requirements

- worktrunk on your `PATH`, or set `worktrunk.path`. Tested with worktrunk 0.80.
- For `mr:` shortcuts, the GitLab CLI `glab` (for `pr:`, the GitHub CLI `gh`), as worktrunk needs them.

## Install (no build step)

```sh
git clone https://github.com/noinfo/worktrunk-vscode ~/.vscode/extensions/local.worktrunk-vscode-0.1.0
```

or package it as a `.vsix`:

```sh
npx @vscode/vsce package --allow-missing-repository
code --install-extension worktrunk-vscode-0.1.0.vsix
```

## Development

```sh
npm test   # unit tests, plain node, no dependencies
```
