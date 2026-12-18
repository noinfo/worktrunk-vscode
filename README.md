# Worktrunk for VS Code

Manage git worktrees with [worktrunk](https://github.com/max-sixty/worktrunk) (`wt`) from inside VS Code. Every action runs through `wt`, so your worktrunk config and lifecycle hooks apply exactly as on the command line.

Status: early. See [plans/](plans/README.md) for what's done and what's next.

## Features

- **Worktrees view** in the Source Control sidebar: every local worktree of the open repo, with main and current marked, commits ahead/behind the default branch, and uncommitted changes. It refreshes when worktrees are added or removed and when the window gets focus.
- **Worktrunk: Show Log**: every `wt` call and its output.

## Requirements

- worktrunk on your `PATH`, or set `worktrunk.path`. Tested with worktrunk 0.80.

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
