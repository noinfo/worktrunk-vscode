const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { parseList, needsApproval } = require('../worktrees');

test('parses wt list json (schema 2)', () => {
  const rows = parseList(fs.readFileSync(path.join(__dirname, 'fixtures/list.json'), 'utf8'));
  assert.deepStrictEqual(rows.map((r) => [r.label, r.description]), [
    ['main', 'main · current'],
    ['feat-a', '↑1 · changes'],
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
