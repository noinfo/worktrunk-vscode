const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { parseList } = require('../worktrees');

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
