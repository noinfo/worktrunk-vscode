# Plan: worktrunk for VS Code

A VS Code extension to manage git worktrees through [worktrunk](https://github.com/max-sixty/worktrunk) (`wt`), so worktrunk's lifecycle hooks run the same way as on the command line. It takes over the job of [worktree-colors](https://github.com/noinfo/worktree-colors).

This folder is the living plan. Each step has its own file with its tasks, decisions and test notes. Update them when something is finished or changes during development or testing.

## Goals

- See the local worktrees of the current repo.
- Create a worktree for a new branch, based on main or on another branch.
- Switch to a worktree, from a sidebar and from the command palette.
- Accept worktrunk shorthands when switching, such as GitLab's `mr:1111`.
- Clean up: remove one or several local worktrees.
- Give every worktree its own window color (worktree-colors' job).

## Principles

- Every action goes through the `wt` CLI, never plain `git worktree`, so hooks and config apply.
- Plain JavaScript, no build step, no runtime dependencies (same style as worktree-colors).
- Smallest complete change; see `AGENTS.md`.

## Steps

| # | Step | Status |
|---|---|---|
| 1 | [Scaffold and list worktrees](01-list.md) | done, needs a test in real VS Code |
| 2 | [Create, switch and remove through `wt`](02-actions.md) | done, needs a test in real VS Code |
| 3 | [Bring in the colors from worktree-colors](03-colors.md) | done, needs a test in real VS Code |
| 4 | [Polish and package](04-polish.md) | done, needs a test in real VS Code |

## Open questions

- None right now. All four steps are done; new ideas go here.
