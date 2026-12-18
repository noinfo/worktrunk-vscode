const test = require('node:test');
const assert = require('node:assert');
const Module = require('module');
const path = require('path');
const { execFileSync } = require('child_process');

// colors.js imports `vscode`; its pure helpers don't use it, so an empty stub is enough.
const load = Module._load;
Module._load = (req, ...rest) => (req === 'vscode' ? {} : load(req, ...rest));
const { _test: c } = require('../colors');
Module._load = load;

test('workspace file stays in worktree-colors storage and matches the post-remove script', () => {
  const context = { globalStorageUri: { fsPath: '/u/globalStorage/local.worktrunk-vscode' } };
  const root = '/home/me/src/repo.feat a';
  const file = c.workspaceFileFor(context, root);
  assert.strictEqual(path.dirname(file), '/u/globalStorage/local.worktree-colors/workspaces');
  // The script computes the same name; run it in dry form by echoing instead of deleting.
  const script = path.join(__dirname, '..', 'scripts', 'remove-vscode-workspace.sh');
  const out = execFileSync('sh', ['-c', `sed 's/^rm -f /echo /' "$0" | WORKTREE_COLORS_DIR=/d sh -s "$1"`, script, root]).toString().trim();
  assert.strictEqual(path.basename(out), path.basename(file));
});

test('colors are deterministic and in sRGB hex', () => {
  const cfg = { get: (_k, d) => d };
  const a = c.colorFor('branch:feat', cfg), b = c.colorFor('branch:feat', cfg);
  assert.deepStrictEqual(a, b);
  assert.match(a.base.bg, /^#[0-9a-f]{6}$/);
  assert.notStrictEqual(c.colorFor('branch:other', cfg).base.bg, a.base.bg);
});

test('repo settings are mirrored, local overrides win, colors on top', () => {
  const { settings } = c.buildWorkspaceSettings(
    { 'editor.tabSize': 8, 'a.b': 1 }, { 'editor.tabSize': 2, 'x.y': true }, { 'a.b': 1 },
    { 'titleBar.activeBackground': '#123456', __css: 'x' });
  assert.deepStrictEqual(settings, {
    'editor.tabSize': 8, 'x.y': true,
    'workbench.colorCustomizations': { 'titleBar.activeBackground': '#123456' },
  });
});

test('cleanup deletes only workspace files of missing worktrees, never the kept one', () => {
  const fs = require('fs'), os = require('os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wtc-'));
  const ws = (name, folder) => {
    fs.writeFileSync(path.join(dir, name), JSON.stringify({ folders: [{ path: folder }] }));
    return path.join(dir, name);
  };
  ws('alive.code-workspace', dir);
  ws('gone.code-workspace', path.join(dir, 'nope'));
  const kept = ws('open.code-workspace', path.join(dir, 'nope'));
  fs.writeFileSync(path.join(dir, 'other.json'), '{}');
  assert.deepStrictEqual(c.cleanupStaleWorkspaces(dir, kept), ['gone.code-workspace']);
  assert.deepStrictEqual(fs.readdirSync(dir).sort(), ['alive.code-workspace', 'open.code-workspace', 'other.json']);
  fs.rmSync(dir, { recursive: true });
});
