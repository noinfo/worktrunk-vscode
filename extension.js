// @ts-check
const vscode = require('vscode');
const path = require('path');
const { spawn } = require('child_process');
const { parseList, needsApproval } = require('./worktrees');
const colors = require('./colors');

/** @type {vscode.OutputChannel} */
let log;

/** Run a command, stream its output to the log, resolve with stdout. Rejects with `.stderr` set. */
function run(cmd, args, cwd) {
  return new Promise((resolve, reject) => {
    log.appendLine(`$ ${cmd} ${args.join(' ')}   (in ${cwd})`);
    // stdin closed: wt must never wait for an interactive prompt.
    const child = spawn(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => { stderr += d; log.append(String(d)); });
    child.on('error', (err) => {
      // @ts-ignore code is set by child_process
      if (err.code === 'ENOENT') err.message = `\`${cmd}\` not found. Install worktrunk or set "worktrunk.path".`;
      log.appendLine(`✗ ${err.message}`);
      reject(Object.assign(err, { stderr }));
    });
    child.on('close', (code) => {
      if (code === 0) return resolve(stdout);
      const last = stderr.trim().split('\n').filter((l) => l.startsWith('✗')).pop();
      const err = new Error(last ? last.replace(/^✗\s*/, '') : `${cmd} exited with code ${code}`);
      log.appendLine(`✗ exit ${code}`);
      reject(Object.assign(err, { stderr }));
    });
  });
}

// Windows Terminal installs its own `wt.exe`, so worktrunk is `git-wt` there.
const wtPath = () => vscode.workspace.getConfiguration('worktrunk').get('path') || (process.platform === 'win32' ? 'git-wt' : 'wt');
// shortcut: only the first workspace folder is used, upgrade when multi-root repos are needed
const cwd = () => vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;

const showError = (e) =>
  vscode.window.showErrorMessage(`Worktrunk: ${e.message}`, 'Show Log').then((a) => a && log.show());

/**
 * Run `wt` with a progress notification. When worktrunk wants approval for project hook
 * commands (it can't prompt without a terminal), ask in VS Code and re-run with --yes.
 */
async function wt(args, title) {
  const go = (a) => vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: `Worktrunk: ${title}` },
    () => run(wtPath(), a, cwd()));
  try {
    return await go(args);
  } catch (e) {
    const cmds = needsApproval(e.stderr || '');
    if (!cmds) throw e;
    const ok = await vscode.window.showWarningMessage(
      'This repo wants to run hook commands that you have not approved yet.',
      { modal: true, detail: cmds }, 'Approve and Run');
    if (!ok) throw new Error('hook commands not approved, nothing was run');
    return go([...args, '--yes']);
  }
}

async function open(target) {
  if (path.resolve(target) === path.resolve(cwd() || '')) return;
  const forceNewWindow = vscode.workspace.getConfiguration('worktrunk').get('openIn') !== 'currentWindow';
  await vscode.commands.executeCommand('vscode.openFolder', await colors.uriToOpen(target), { forceNewWindow });
}

/** `wt switch …`, then open the worktree it reports. */
async function switchTo(args, title, refresh) {
  try {
    const out = await wt(['switch', ...args, '--no-cd', '--format', 'json'], title);
    await open(JSON.parse(out).path);
  } catch (e) {
    showError(e);
  } finally {
    refresh();
  }
}

const listRows = async () => parseList(await run(wtPath(), ['list', '--format', 'json'], cwd()));
// One `wt list` per refresh, shared by the view and the status bar.
let cached;
let listing = 0; // `wt list` runs in flight, so focus refreshes don't pile up
const rows = () => {
  if (!cached) { listing++; cached = listRows().finally(() => listing--); }
  return cached;
};

/** Status bar: current worktree with its markers; click to switch. */
async function updateStatus(item) {
  let cur;
  try { cur = cwd() && (await rows()).find((r) => r.current); } catch { /* the view reports errors */ }
  if (!cur) return item.hide();
  const marks = (cur.dirty ? ' ●' : '') + (cur.unpushed ? ` ⇡${cur.neverPushed ? '' : cur.unpushed}` : '');
  item.text = `$(git-branch) ${cur.label}${marks}`;
  item.tooltip = new vscode.MarkdownString(
    `**${cur.label}**${cur.main ? ' (main worktree)' : ''}\n\n\`${cur.path}\`\n\n${cur.description}\n\nClick to switch worktree`);
  item.show();
}

async function mergeCmd(refresh) {
  let all;
  try { all = await listRows(); } catch (e) { return showError(e); }
  const cur = all.find((r) => r.current), main = all.find((r) => r.main);
  if (!cur || cur.main || !cur.branch) {
    return vscode.window.showInformationMessage('Worktrunk: run Merge from the window of a linked worktree with a branch.');
  }
  const ok = await vscode.window.showWarningMessage(
    `Merge ${cur.label} into the default branch?`,
    { modal: true, detail: 'wt merge commits any changes, squashes, rebases, fast-forwards the default branch and removes this worktree. Your hooks run as usual.' },
    'Merge');
  if (!ok) return;
  try {
    await wt(['merge', '--format', 'json'], `merging ${cur.label}`);
    colors.forget(cur.path);
    // This window's folder is gone now; reopen it on the main worktree.
    if (main) {
      await vscode.commands.executeCommand('vscode.openFolder', await colors.uriToOpen(main.path), { forceReuseWindow: true });
    }
  } catch (e) {
    showError(e);
  } finally {
    refresh();
  }
}

async function switchCmd(refresh, row) {
  if (row) return switchTo([row.branch || row.path], `switching to ${row.label}`, refresh);
  const qp = vscode.window.createQuickPick();
  qp.placeholder = 'Worktree, branch, or shortcut like mr:1111, pr:12, ^ (default branch), - (previous)';
  qp.busy = true;
  qp.show();
  listRows().then((rows) => {
    qp.items = rows.map((r) => ({ label: r.label, description: r.description, detail: r.path, target: r.branch || r.path }));
    qp.busy = false;
  }, showError);
  const target = await new Promise((resolve) => {
    qp.onDidAccept(() => {
      const v = qp.value.trim();
      // worktrunk shortcuts (`-`, `^`, `@`, `pr:12`) can't be branch names, so a fuzzy row match like
      // `feat-a` for `-` must not win. Other text picks the highlighted row, or goes to `wt switch` as is.
      // shortcut: a new name that fuzzy-matches a row (`feat` vs `feat-a`) picks the row, upgrade if that bites.
      resolve(/^[-^@]$|:/.test(v) ? v : qp.selectedItems[0]?.target || v);
      qp.hide();
    });
    qp.onDidHide(() => resolve(undefined));
  });
  qp.dispose();
  if (target) await switchTo([target], `switching to ${target}`, refresh);
}

async function createCmd(refresh, row) {
  let base = row?.branch;
  if (!base) {
    let data;
    try { data = JSON.parse(await run(wtPath(), ['list', '--format', 'json', '--branches'], cwd())); }
    catch (e) { return showError(e); }
    const def = data.repo?.default_branch;
    const others = data.items.map((i) => i.branch).filter((b) => b && b !== def);
    const pick = await vscode.window.showQuickPick(
      [{ label: def || '^', description: 'default branch' }, ...others.map((b) => ({ label: b }))],
      { placeHolder: 'Base the new branch on…' });
    if (!pick) return;
    base = pick.label;
  }
  const name = await vscode.window.showInputBox({
    prompt: `New branch, based on ${base}`,
    validateInput: (v) => (/\s/.test(v) ? 'No spaces in branch names' : undefined),
  });
  if (name) await switchTo(['--create', name, '--base', base], `creating ${name}`, refresh);
}

async function removeCmd(refresh, row, selected) {
  let rows = selected?.length ? selected : row ? [row] : undefined;
  if (!rows) {
    let all;
    try { all = await listRows(); } catch (e) { return showError(e); }
    const picks = await vscode.window.showQuickPick(
      all.filter((r) => !r.main && !r.current).map((r) => ({
        label: (r.dirty ? '$(warning) ' : '') + r.label, description: r.description, detail: r.path, row: r })),
      { canPickMany: true, placeHolder: 'Worktrees to remove ($(warning) = uncommitted changes)' });
    if (!picks?.length) return;
    rows = picks.map((p) => p.row);
  }
  rows = rows.filter((r) => !r.main && !r.current);
  if (!rows.length) return;
  const dirty = rows.filter((r) => r.dirty);
  const names = rows.map((r) => r.label).join(', ');
  const detail = dirty.length
    ? `Uncommitted changes will be lost in: ${dirty.map((r) => r.label).join(', ')}`
    : 'Branches that are merged are deleted too.';
  const ok = await vscode.window.showWarningMessage(`Remove ${names}?`, { modal: true, detail }, 'Remove');
  if (!ok) return;
  const args = ['remove', ...rows.map((r) => r.branch || r.path), '--foreground'];
  if (dirty.length) args.push('--force');
  try {
    await wt(args, `removing ${names}`);
    rows.forEach((r) => colors.forget(r.path));
  } catch (e) { showError(e); } finally { refresh(); }
}

class WorktreeProvider {
  constructor() {
    this._changed = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._changed.event;
  }
  refresh() { this._changed.fire(undefined); }

  /** @param {any} row */
  getTreeItem(row) {
    const item = new vscode.TreeItem(row.label);
    item.description = row.description;
    item.tooltip = new vscode.MarkdownString(`**${row.label}**\n\n\`${row.path}\`\n\n${row.subject}`);
    item.iconPath = colors.iconFor(row.path, row.current)
      || new vscode.ThemeIcon(row.current ? 'check' : row.main ? 'home' : 'git-branch');
    // Own scheme so only WorktreeDecorations colors these rows, not git's file decorations.
    item.resourceUri = vscode.Uri.from({ scheme: 'worktrunk', path: row.path, query: decorationKey(row) });
    item.contextValue = row.main ? 'worktree.main' : row.current ? 'worktree.current' : 'worktree';
    if (!row.current) item.command = { command: 'worktrunk.switch', title: 'Switch', arguments: [row] };
    return item;
  }

  async getChildren(row) {
    if (row || !cwd()) return [];
    // No error pop-up: this runs on every focus, and the welcome text links to the log.
    // run() logs failed commands; this also logs output that doesn't parse.
    try { return await rows(); } catch (e) { log.appendLine(`✗ ${e.message}`); return []; }
  }
}

const decorationKey = (r) => (r.dirty ? 'd' : '') + (r.unpushed ? 'u' : '');

/** Badge and label color: uncommitted wins over unpushed, as it is the easier one to lose. */
class WorktreeDecorations {
  provideFileDecoration(uri) {
    if (uri.scheme !== 'worktrunk' || !uri.query) return;
    const d = uri.query.includes('d'), u = uri.query.includes('u');
    return new vscode.FileDecoration(
      (d ? '●' : '') + (u ? '⇡' : ''),
      [d && 'uncommitted changes', u && 'unpushed commits'].filter(Boolean).join(', '),
      new vscode.ThemeColor(d ? 'gitDecoration.modifiedResourceForeground' : 'gitDecoration.untrackedResourceForeground'));
  }
}

async function watchWorktrees(context, refresh) {
  if (!cwd()) return;
  try {
    const common = path.resolve(cwd(), (await run('git', ['rev-parse', '--git-common-dir'], cwd())).trim());
    // Linked worktrees register themselves under <common git dir>/worktrees/<name>.
    const w = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(vscode.Uri.file(common), 'worktrees/*'));
    w.onDidCreate(refresh); w.onDidDelete(refresh);
    context.subscriptions.push(w);
  } catch { /* not a git repo: the view shows its welcome text */ }
}

function activate(context) {
  log = vscode.window.createOutputChannel('Worktrunk');
  const provider = new WorktreeProvider();
  const status = vscode.window.createStatusBarItem('worktrunk.current', vscode.StatusBarAlignment.Left, 100);
  status.name = 'Worktrunk: current worktree';
  status.command = 'worktrunk.switch';
  const refresh = () => { cached = undefined; provider.refresh(); updateStatus(status); };
  context.subscriptions.push(
    log,
    status,
    vscode.commands.registerCommand('worktrunk.merge', () => mergeCmd(refresh)),
    vscode.window.registerFileDecorationProvider(new WorktreeDecorations()),
    vscode.window.createTreeView('worktrunk.worktrees', { treeDataProvider: provider, canSelectMany: true }),
    vscode.commands.registerCommand('worktrunk.switch', (row) => switchCmd(refresh, row)),
    vscode.commands.registerCommand('worktrunk.create', (row) => createCmd(refresh, row)),
    vscode.commands.registerCommand('worktrunk.remove', (row, selected) => removeCmd(refresh, row, selected)),
    vscode.commands.registerCommand('worktrunk.refresh', refresh),
    vscode.commands.registerCommand('worktrunk.showLog', () => log.show()),
    vscode.window.onDidChangeWindowState((s) => s.focused && !listing && refresh()),
    vscode.workspace.onDidChangeWorkspaceFolders(refresh),
  );
  watchWorktrees(context, refresh);
  colors.activate(context, log);
  updateStatus(status);
}

module.exports = { activate };
