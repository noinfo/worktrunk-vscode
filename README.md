# Worktrunk for VS Code

Manage git worktrees with [worktrunk](https://github.com/max-sixty/worktrunk) (`wt`) from inside VS Code. Every action runs through `wt`, so your worktrunk config and lifecycle hooks apply exactly as on the command line.

Status: early. See [plans/](plans/README.md) for what's done and what's next.

## Features

- **Worktrees view** in the Source Control sidebar: every local worktree of the open repo. Each row shows:
  - `● uncommitted`: staged, modified or untracked files in the worktree.
  - `⇡2 unpushed`: commits not yet on the branch's upstream. `⇡ never pushed`: the branch has its own commits but no upstream at all. `no upstream`: no upstream and no commits of its own yet.
  - `⇣1 to pull`: the upstream has commits you don't have.
  - `↑3 ↓1 vs main`: commits ahead of and behind the default branch.
  - Rows with uncommitted changes get a `●` badge in the git "modified" color, rows with only unpushed commits a `⇡` badge in the git "untracked" color.

  The view refreshes when worktrees are added or removed and when the window gets focus.
- **wt: Switch Worktree…**: pick a worktree, or type a branch or a worktrunk shortcut (`mr:1111`, `pr:12`, `^` for the default branch, `-` for the previous worktree). It runs `wt switch`, so hooks run, then opens the worktree. Clicking a worktree in the view does the same.
- **wt: Create Worktree…**: a new branch based on the default branch or any other branch, through `wt switch --create … --base …`. From a worktree's context menu, the base is that worktree's branch.
- **wt: Remove Worktrees…**: pick one or several worktrees (those with uncommitted changes are marked), confirm, and they are removed through `wt remove`. Merged branches are deleted too, as worktrunk does by default. Also on each worktree in the view, where several can be selected at once.
- **Hook approvals**: worktrunk can't ask for approval of new project hook commands without a terminal, so the extension shows the commands in a dialog and re-runs with `--yes` if you approve. That approval applies to that one run. To approve for good, run `wt config approvals add` in a terminal.
- **wt: Show Log**: every `wt` call and its output, hook output included. Failures show an error with a link to it.

## Settings

| Setting | Default | |
|---|---|---|
| `worktrunk.path` | `wt` | path to the `wt` executable |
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

1. Bump `version` in `package.json` and push to `main`.
2. Either create a release `v0.2.0` on GitHub (Releases › Draft a new release, new tag `v0.2.0`), or tag and push: `git tag v0.2.0 && git push origin v0.2.0`.

GitHub Actions runs the tests, builds the `.vsix` and attaches it to the release (creating the release if you only pushed a tag). The tag must match the version in `package.json`, or the build fails. Every other push to `main` also builds a `.vsix`, downloadable from the workflow run's artifacts.
