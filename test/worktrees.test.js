const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { parseList, needsApproval } = require('../worktrees');

test('parses wt list json (schema 2)', () => {
  const rows = parseList(fs.readFileSync(path.join(__dirname, 'fixtures/list.json'), 'utf8'));
  assert.deepStrictEqual(rows.map((r) => [r.label, r.description]), [
    ['main', 'main worktree · current'],
    ['feat-a', '● uncommitted · ⇡ never pushed · ↑1 vs main'],
    ['(detached abc1234)', ''],
  ]);
  assert.strictEqual(rows.length, 3, 'branches without a worktree are skipped');
});

test('rejects unexpected output', () => {
  assert.throws(() => parseList('{}'), /no items/);
});

test('extracts hook commands that need approval', () => {
  const stderr = [
    '▲ repo needs approval to execute 1 command:',
    '○ pre-start hello:',
    '  echo HOOK-RAN {{ branch }}',
    '✗ Cannot prompt for approval in non-interactive environment',
    '↳ To skip prompts in CI/CD, add --yes',
  ].join('\n');
  assert.strictEqual(needsApproval(stderr), '○ pre-start hello:\n  echo HOOK-RAN {{ branch }}');
  assert.strictEqual(needsApproval('✗ Cannot remove worktree: feat-a has uncommitted changes'), null);
});

test('tells uncommitted, unpushed and never pushed apart', () => {
  const wt = (changes = {}) => ({ path: '/p', main: false, current: false, changes });
  const json = JSON.stringify({ repo: { default_branch: 'trunk' }, items: [
    { branch: 'pushed-ahead', worktree: wt(), default_branch: { ahead: 3, behind: 1 }, upstream: { ahead: 2, behind: 1 } },
    { branch: 'in-sync', worktree: wt({ staged: true }), default_branch: { ahead: 1, behind: 0 }, upstream: { ahead: 0, behind: 0 } },
    { branch: 'fresh', worktree: wt(), default_branch: { ahead: 0, behind: 0 } },
  ] });
  const rows = parseList(json);
  assert.deepStrictEqual(rows.map((r) => [r.description, r.dirty, r.unpushed]), [
    ['⇡2 unpushed · ⇣1 to pull · ↑3 ↓1 vs trunk', false, 2],
    ['● uncommitted · ↑1 vs trunk', true, 0],
    ['no upstream', false, 0],
  ]);
});
