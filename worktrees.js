// @ts-check
// Pure helpers (no vscode import) so they can be unit tested with `node --test`.

/** Turn `wt list --format json` output into the rows the sidebar shows. */
function parseList(json) {
  const data = JSON.parse(json);
  if (!Array.isArray(data.items)) throw new Error('unexpected `wt list` output: no items array');
  return data.items.filter((i) => i.worktree && i.worktree.path).map(toRow);
}

function toRow(item) {
  const wt = item.worktree;
  const dirty = Object.entries(wt.changes || {}).some(([k, v]) => k !== 'diff' && v === true);
  const db = item.default_branch;
  const parts = [];
  if (wt.main) parts.push('main');
  if (wt.current) parts.push('current');
  if (db && db.ahead) parts.push(`↑${db.ahead}`);
  if (db && db.behind) parts.push(`↓${db.behind}`);
  if (dirty) parts.push('changes');
  return {
    label: item.branch || `(detached ${item.head ? item.head.short_sha : ''})`.replace(' )', ')'),
    branch: item.branch || null,
    path: wt.path,
    main: !!wt.main,
    current: !!wt.current,
    dirty,
    description: parts.join(' · '),
    subject: item.head ? item.head.subject : '',
  };
}

module.exports = { parseList };
