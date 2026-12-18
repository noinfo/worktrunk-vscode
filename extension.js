// @ts-check
const vscode = require('vscode');
const path = require('path');
const { execFile } = require('child_process');
const { parseList } = require('./worktrees');

/** @type {vscode.OutputChannel} */
let log;

/** Run a command, log it and its output, resolve with stdout. */
function run(cmd, args, cwd) {
  return new Promise((resolve, reject) => {
    log.appendLine(`$ ${cmd} ${args.join(' ')}   (in ${cwd})`);
    execFile(cmd, args, { cwd, maxBuffer: 16 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (stderr) log.appendLine(stderr.trimEnd());
      if (err) {
        // @ts-ignore code is set by child_process
        if (err.code === 'ENOENT') err.message = `\`${cmd}\` not found. Install worktrunk or set "worktrunk.path".`;
        log.appendLine(`✗ ${err.message}`);
        return reject(err);
      }
      resolve(stdout);
    });
  });
}

const wtPath = () => vscode.workspace.getConfiguration('worktrunk').get('path') || 'wt';
// shortcut: only the first workspace folder is used, upgrade when multi-root repos are needed
const cwd = () => vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;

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
    item.iconPath = new vscode.ThemeIcon(row.current ? 'check' : row.main ? 'home' : 'git-branch');
    item.resourceUri = vscode.Uri.file(row.path);
    item.contextValue = row.main ? 'worktree.main' : row.current ? 'worktree.current' : 'worktree';
    return item;
  }

  async getChildren(row) {
    if (row || !cwd()) return [];
    try {
      return parseList(await run(wtPath(), ['list', '--format', 'json'], cwd()));
    } catch (e) {
      vscode.window.showErrorMessage(`Worktrunk: ${e.message}`, 'Show Log').then((a) => a && log.show());
      return [];
    }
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
  const refresh = () => provider.refresh();
  context.subscriptions.push(
    log,
    vscode.window.registerTreeDataProvider('worktrunk.worktrees', provider),
    vscode.commands.registerCommand('worktrunk.refresh', refresh),
    vscode.commands.registerCommand('worktrunk.showLog', () => log.show()),
    vscode.window.onDidChangeWindowState((s) => s.focused && refresh()),
    vscode.workspace.onDidChangeWorkspaceFolders(refresh),
  );
  watchWorktrees(context, refresh);
}

module.exports = { activate };
