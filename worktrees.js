// @ts-check
// Pure helpers (no vscode import) so they can be unit tested with `node --test`.

/** Turn `wt list --format json` output into the rows the sidebar shows. */
function parseList(json) {
  const data = JSON.parse(json);
  if (!Array.isArray(data.items)) throw new Error('unexpected `wt list` output: no items array');
  const def = (data.repo && data.repo.default_branch) || 'main';
  return data.items.filter((i) => i.worktree && i.worktree.path).map((i) => toRow(i, def));
}

function toRow(item, def) {
  const wt = item.worktree;
  const dirty = Object.entries(wt.changes || {}).some(([k, v]) => k !== 'diff' && v === true);
  const db = item.default_branch;
  const up = item.upstream;
  // No upstream but commits of its own: the whole branch exists only here.
  const neverPushed = !up && !!item.branch && !wt.main && !!(db && db.ahead);
  const unpushed = up ? up.ahead : neverPushed ? db.ahead : 0;
  const parts = [];
  if (wt.main) parts.push('main worktree');
  if (wt.current) parts.push('current');
  if (dirty) parts.push('● uncommitted');
  if (up && up.ahead) parts.push(`⇡${up.ahead} unpushed`);
  if (neverPushed) parts.push('⇡ never pushed');
  else if (!up && item.branch && !wt.main) parts.push('no upstream');
  if (up && up.behind) parts.push(`⇣${up.behind} to pull`);
  const vs = [db && db.ahead ? `↑${db.ahead}` : '', db && db.behind ? `↓${db.behind}` : ''].filter(Boolean);
  if (vs.length) parts.push(`${vs.join(' ')} vs ${def}`);
  return {
    label: item.branch || `(detached ${item.head ? item.head.short_sha : ''})`.replace(' )', ')'),
    branch: item.branch || null,
    path: wt.path,
    main: !!wt.main,
    current: !!wt.current,
    dirty,
    unpushed,
    neverPushed,
    description: parts.join(' · '),
    subject: item.head ? item.head.subject : '',
  };
}

/** The hook commands worktrunk wants approved, from its stderr, or null if that isn't the error. */
function needsApproval(stderr) {
  if (!stderr.includes('Cannot prompt for approval')) return null;
  const lines = stderr.split('\n');
  const start = lines.findIndex((l) => l.includes('needs approval'));
  const end = lines.findIndex((l) => l.includes('Cannot prompt for approval'));
  return lines.slice(start + 1, end).join('\n').trim() || stderr.trim();
}

module.exports = { parseList, needsApproval };
