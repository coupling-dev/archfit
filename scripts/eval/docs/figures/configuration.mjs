// The figures of docs/configuration.md. The data is the example policy at the
// top of that page. Facts come from internal/policy/resolved (default modes,
// min_balance), internal/assessment/change (the rules), internal/assessment/count
// (the exception holds through its expires date) and internal/policy/resolved/
// expires.go (the days left).

import { Fig } from './kit.mjs';

// ------------------------------------------------------------------ 1 graph

function graph() {
  const f = new Fig({
    file: 'configuration-graph',
    title: 'The example policy as a graph of modules and layers',
    desc: 'The example policy as a graph. The cmd layer is outer and holds app. The core layer is inner and holds pkg_runtime, pkg_chaos, pkg_container, and pkg_util. An edge that depends_on lists is allowed. The edge from pkg_chaos to pkg_runtime is not listed, so it is a graph error in ask mode. The edge from pkg_runtime to app goes from the inner layer to the outer layer, so it is a layers error in deny mode. The edge from pkg_util to pkg_container closes a cycle, so it is a cycle error in deny mode.',
    h: 446,
    loop: 12,
  });
  f.stage();

  const W = 128;
  const H = 56;
  const cy = 300;
  const mods = {
    pkg_runtime: { x: 44, path: 'pkg/runtime/**' },
    pkg_chaos: { x: 201, path: 'pkg/chaos/**' },
    pkg_container: { x: 358, path: 'pkg/container/**' },
    pkg_util: { x: 515, path: 'pkg/util/**' },
  };
  const cx = (k) => mods[k].x + W / 2;
  const app = { x: 195, y: 100, w: 140 };

  f.add(
    f.text(40, 42, 'LAYERS: core, cmd · INNER LAYER FIRST', { cls: 'cap' }),
    f.text(688, 42, 'WHAT EACH EDGE GIVES', { cls: 'cap' }),
    f.rect(24, 62, 640, 118, 'y1', { r: 14 }),
    f.rect(24, 232, 640, 190, 'y3', { r: 14 }),
  );

  // the tags sit at the right end of each band
  const tag = (label, level, y) => {
    const t = f.layerTag(0, 0, label, level);
    return `<g transform="translate(${664 - 14 - t.w} ${y})">${t.svg}</g>`;
  };
  f.add(tag('cmd · outer layer', 1, 72), tag('core · inner layer', 4, 242));

  // paths of the edges
  const pAppChaos = [[cx('pkg_chaos'), app.y + 56], [cx('pkg_chaos'), cy - 2]];
  const pChaosCont = [[mods.pkg_chaos.x + W, cy + 28], [mods.pkg_container.x - 2, cy + 28]];
  const pContUtil = [[mods.pkg_container.x + W, cy + 28], [mods.pkg_util.x - 2, cy + 28]];
  const pGraph = [[cx('pkg_chaos'), cy + H], [cx('pkg_chaos'), 392], [cx('pkg_runtime'), 392], [cx('pkg_runtime'), cy + H + 2]];
  const pLayers = [[cx('pkg_runtime'), cy], [cx('pkg_runtime'), app.y + 28], [app.x - 2, app.y + 28]];
  const pCycle = [[cx('pkg_util'), cy + H], [cx('pkg_util'), 392], [cx('pkg_container'), 392], [cx('pkg_container'), cy + H + 2]];

  f.add(
    f.arrow(pAppChaos),
    f.arrow(pChaosCont),
    f.arrow(pContUtil),
    f.arrow(pGraph, { role: 'warn', dash: true }),
    f.arrow(pLayers, { role: 'bad' }),
    f.arrow(pCycle, { role: 'bad' }),
  );

  // modules
  f.add(
    f.rect(app.x, app.y, app.w, 56, 'card'),
    f.text(app.x + app.w / 2, app.y + 24, 'app', { cls: 't2 b m', anchor: 'middle' }),
    f.text(app.x + app.w / 2, app.y + 42, 'cmd/**', { cls: 't3 mu m', anchor: 'middle' }),
  );
  for (const [name, m] of Object.entries(mods)) {
    f.add(
      f.rect(m.x, cy, W, H, 'card'),
      f.text(m.x + W / 2, cy + 24, name, { cls: 't2 b m', anchor: 'middle', maxW: W - 6 }),
      f.text(m.x + W / 2, cy + 42, m.path, { cls: 't3 mu m', anchor: 'middle', maxW: W - 4 }),
    );
  }

  // edge labels
  const lab = (x, y, text, role) => f.chip(x, y, text, { role, mono: true, center: true }).svg;
  f.add(
    lab(cx('pkg_runtime'), 200, 'layers · deny', 'bad'),
    lab((cx('pkg_chaos') + cx('pkg_runtime')) / 2, 380, 'graph · ask', 'warn'),
    lab((cx('pkg_util') + cx('pkg_container')) / 2, 380, 'cycle · deny', 'bad'),
  );

  // legend
  const rows = [
    { role: 'n', name: [['b', 'allowed']], desc: 'depends_on lists the target', dash: false },
    { role: 'warn', name: [['m b k-warn', 'graph'], ['mu', ' · ask']], desc: 'depends_on omits the target', dash: true },
    { role: 'bad', name: [['m b k-bad', 'layers'], ['mu', ' · deny']], desc: 'inner layer uses outer layer' },
    { role: 'bad', name: [['m b k-bad', 'cycle'], ['mu', ' · deny']], desc: 'the edge closes a cycle' },
  ];
  const ry = (i) => 58 + i * 72;
  const wins = [[0.4, 2.8], [3.2, 5.2], [5.6, 8.2], [8.6, 10.8]];
  rows.forEach((r, i) => {
    const y = ry(i);
    const mid = y + 29;
    f.add(
      f.rect(688, y, 288, 58, 'card', { r: 10 }),
      f.show([wins[i]], f.rect(688, y, 288, 58, `s-${r.role === 'n' ? 'engine' : r.role}`, { r: 10 })),
      f.arrow([[704, mid], [740, mid]], { role: r.role, dash: !!r.dash, r: 4 }),
      f.rich(756, mid - 3, r.name, { cls: 't2', maxW: 208 }),
      f.text(756, mid + 14, r.desc, { cls: 't3 mu', maxW: 208 }),
    );
  });
  f.add(
    f.lines(688, 360, ['One edge can break more than one rule.', 'The layers and cycle edges are graph', 'errors too, because depends_on omits them.'], { cls: 't3 mu', lh: 17, maxW: 288 }),
  );

  // motion: one packet per kind of edge, with its legend row lit
  const leg = (pts, t0, t1) => ({ pts, t0, t1 });
  f.add(
    f.packet([leg(pAppChaos, 0.4, 1.0), leg(pChaosCont, 1.1, 1.6), leg(pContUtil, 1.7, 2.3)], { role: 'engine' }),
    f.packet([leg(pGraph, 3.2, 4.8)], { role: 'warn' }),
    f.packet([leg(pLayers, 5.6, 7.8)], { role: 'bad' }),
    f.packet([leg(pCycle, 8.6, 10.4)], { role: 'bad' }),
  );
  return f;
}

// ---------------------------------------------------------------- 2 surface

function surface() {
  const f = new Fig({
    file: 'configuration-surface',
    title: 'The surface of a module gives each use its balance',
    desc: 'pkg_chaos can depend on pkg_container, which has high volatility. A use of pkg/container, the public part, is contract, with a balance of 9 out of 10, and the check passes. A use of pkg/container/types, the model part, is model, with a balance of 7, equal to min_balance 7, and the check passes. A use of any other path, such as pkg/container/docker, is intrusive, with a balance of 2. That is less than min_balance 7, so the coupling rule reports that the use is past the surface.',
    h: 460,
    loop: 10,
  });
  f.stage();

  const rowY = [112, 194, 276];
  const rowH = 70;
  const mid = rowY.map((y) => y + rowH / 2);
  const T = { x: 300, y: 62, w: 360, h: 298 };

  f.add(
    f.text(40, 42, 'SOURCE', { cls: 'cap' }),
    f.text(T.x + 16, 42, 'TARGET MODULE AND ITS SURFACE', { cls: 'cap' }),
    f.text(700, 42, 'BALANCE · TARGET high · min_balance 7', { cls: 'cap' }),
  );

  // source
  f.add(
    f.rect(30, rowY[0], 190, rowY[2] + rowH - rowY[0], 'card'),
    f.text(46, rowY[1] + 22, 'pkg_chaos', { cls: 't1 m', maxW: 160 }),
    f.text(46, rowY[1] + 44, 'depends_on:', { cls: 't3 mu m' }),
    f.text(46, rowY[1] + 62, '[pkg_container]', { cls: 't3 mu m', maxW: 160 }),
  );

  // target card
  f.add(
    f.rect(T.x, T.y, T.w, T.h, 'card', { r: 14 }),
    f.text(T.x + 16, T.y + 30, 'pkg_container', { cls: 't1 m' }),
  );
  const vol = f.chip(0, 0, 'volatility: high', { role: 'warn', mono: true });
  f.add(`<g transform="translate(${T.x + T.w - 16 - vol.w} ${T.y + 12})">${vol.svg}</g>`);

  const rowX = T.x + 16;
  const rowW = T.w - 32;
  const rowsData = [
    { cls: 's-engine', title: 'public: [pkg/container]', sub: 'the contract: the package itself', kind: 'contract' },
    { cls: 'y3', title: 'model: [pkg/container/types]', sub: 'the shared model', kind: 'model' },
    { cls: 's-bad dash', title: 'every other path', sub: 'pkg/container/docker, …: the inside', kind: 'intrusive' },
  ];
  rowsData.forEach((r, i) => {
    f.add(
      f.rect(rowX, rowY[i], rowW, rowH, r.cls, { r: 10 }),
      f.text(rowX + 16, rowY[i] + 30, r.title, { cls: 't2 b m', maxW: rowW - 28 }),
      f.text(rowX + 16, rowY[i] + 52, r.sub, { cls: 't3 mu', maxW: rowW - 28 }),
    );
  });

  // uses
  const roles = ['engine', 'engine', 'bad'];
  const paths = mid.map((y) => [[220, y], [rowX - 2, y]]);
  paths.forEach((p, i) => f.add(f.arrow(p, { role: roles[i] })));
  rowsData.forEach((r, i) => {
    const c = f.chip(0, 0, r.kind, { role: roles[i] });
    f.add(`<g transform="translate(${(220 + rowX) / 2 - c.w / 2} ${mid[i] - 31})">${c.svg}</g>`);
  });

  // results
  const results = [
    { pill: '9/10', role: 'ok', glyph: 'check', word: 'pass', sub: 'above min_balance' },
    { pill: '7/10', role: 'ok', glyph: 'check', word: 'pass', sub: 'equal to min_balance' },
    { pill: '2/10', role: 'bad', glyph: 'cross', word: 'coupling error', sub: 'less than min_balance' },
  ];
  results.forEach((r, i) => {
    const y = mid[i];
    f.add(
      f.arrow([[T.x + T.w, y], [690, y]], { role: 'n', head: false, dash: true, r: 4 }),
      f.pill(700, y - 26, 96, 28, r.pill, r.role, { glyph: r.glyph }),
      f.text(808, y - 7, r.word, { cls: `t2 b k-${r.role}`, maxW: 168 }),
      f.text(700, y + 26, r.sub, { cls: 't3 mu', maxW: 270 }),
    );
  });

  // the rule
  f.add(
    f.rect(30, 378, 940, 62, 'well', { r: 12 }),
    f.rich(46, 404, [['m b', 'coupling'], ['', ' is an error when the balance is less than '], ['m b', 'min_balance'], ['', ' (default 7). The next step: use the surface, or ask an owner.']], { cls: 't2', maxW: 908 }),
    f.text(46, 427, 'With no public key and no model key, the whole module is public, so every use is contract.', { cls: 't3 mu', maxW: 908 }),
  );

  // motion: one use after the other, its row and its result lit
  const leg = (p, t0, t1) => ({ pts: p, t0, t1 });
  const ring = (i, t0, t1, role) => f.show([[t0, t1]], f.rect(rowX - 3, rowY[i] - 3, rowW + 6, rowH + 6, `ring-${role}`, { r: 12 }));
  f.add(
    f.packet([leg(paths[0], 0.4, 1.4)], { role: 'engine' }),
    f.packet([leg(paths[1], 3.0, 4.0)], { role: 'engine' }),
    f.packet([leg(paths[2], 5.6, 6.6)], { role: 'bad' }),
    ring(0, 1.3, 2.8, 'engine'),
    ring(1, 3.9, 5.4, 'engine'),
    ring(2, 6.5, 9.4, 'bad'),
  );
  return f;
}

// -------------------------------------------------------------- 3 exception

function exception() {
  const f = new Fig({
    file: 'configuration-exception',
    title: 'One exception over time',
    desc: 'A timeline of one exception. An owner adds it with rule, from, to, expires, and why. Through the expires date, 2027-03-31, the exception holds: the check removes its errors from the base and the head before the count. From 2027-04-01 it is expired: every change fails while the code still breaks the rule. The command archfit rules shows the days left, then 0 days on the last day, then expired. After the date, fixed code gives no error, and a later date from an owner makes the exception hold again.',
    h: 420,
    loop: 12,
  });
  f.stage();

  const X0 = 60;
  const XE = 600;
  const X1 = 900;
  const by = 128;
  const bh = 84;
  const axis = 250;

  f.add(
    f.text(X0, 42, 'ONE EXCEPTION OVER TIME · DAYS ARE UTC CALENDAR DAYS', { cls: 'cap' }),
    // the labels above the bar
    f.text(X0, 74, 'An owner adds it', { cls: 't1' }),
    f.text(X0, 94, 'rule, from, to, expires, why', { cls: 't3 mu m' }),
    f.text(XE, 74, 'expires: 2027-03-31', { cls: 't1 m' }),
    f.text(XE, 94, 'the last day that it holds', { cls: 't3 mu' }),
    `<path d="M${X0} 104V${by}M${XE} 104V${by + bh}" class="l-n"/>`,
  );

  // the two states
  f.add(
    f.rect(X0, by, XE - X0 - 3, bh, 's-ok', { r: 12 }),
    f.rect(XE + 3, by, X1 - XE - 3, bh, 's-bad', { r: 12 }),
    f.pill(X0 + 16, by + 12, 100, 26, 'holds', 'ok', { glyph: 'check' }),
    f.lines(X0 + 16, by + 58, ['The check removes its errors from the base', 'and the head before the count.'], { cls: 't2 mu', lh: 18, maxW: XE - X0 - 40 }),
    f.pill(XE + 19, by + 12, 124, 26, 'expired', 'bad', { glyph: 'cross' }),
    f.text(XE + 156, by + 30, 'from 2027-04-01', { cls: 't2 b m k-bad', maxW: 130 }),
    f.lines(XE + 19, by + 58, ['Every change fails while the code', 'still breaks the rule.'], { cls: 't2 mu', lh: 18, maxW: X1 - XE - 30 }),
  );

  // the axis, with three days
  f.add(f.arrow([[X0, axis], [X1 + 24, axis]], { role: 'n', r: 4 }), f.text(X1 + 34, axis + 4, 'time', { cls: 't3 mu' }));
  const days = [
    { x: 330, on: 'on 2026-12-04', label: '2027-03-31 (117 days)', role: 'ok' },
    { x: 576, on: 'on 2027-03-31', label: '2027-03-31 (0 days)', role: 'ok' },
    { x: 770, on: 'from 2027-04-01', label: '2027-03-31 (expired)', role: 'bad' },
  ];
  days.forEach((d) => {
    const c = f.chip(d.x, 276, d.label, { role: d.role, mono: true, center: true, h: 26 });
    f.add(
      `<path d="M${d.x} ${d.x < XE ? by + bh : by + bh}V${axis}" class="hair dash"/>`,
      `<circle cx="${d.x}" cy="${axis}" r="5" class="f-${d.role}"/>`,
      f.text(d.x, 270, d.on, { cls: 't3 mu', anchor: 'middle' }),
      c.svg.replace(/y="276"/, 'y="278"'),
    );
  });
  f.add(
    f.text(X0, 288, 'archfit rules', { cls: 't3 b m' }),
    f.text(X0, 304, 'shows:', { cls: 't3 mu' }),
  );

  // after the date
  f.add(f.text(X0, 346, 'AFTER THE DATE', { cls: 'cap' }));
  const card = (x, role, icon, text) => [
    f.rect(x, 358, 410, 44, `s-${role}`, { r: 12 }),
    f.icon(icon, x + 14, 370, 20, role),
    f.text(x + 46, 385, text, { cls: 't2', maxW: 410 - 58 }),
  ];
  f.add(
    card(X0, 'ok', 'check', 'Fix the code: the check gives no error.'),
    card(X0 + 430, 'app', 'key', 'An owner sets a later date: it holds again.'),
  );

  // motion: a day moves along the axis
  const leg = (a, b, t0, t1) => ({ pts: [[a, axis], [b, axis]], t0, t1 });
  const ring = (x, w, wins, role) => f.show(wins, f.rect(x - 3, by - 3, w + 6, bh + 6, `ring-${role}`, { r: 14 }));
  f.add(
    f.packet([leg(X0, XE - 6, 0.6, 5.2)], { role: 'ok' }),
    f.packet([leg(XE + 6, X1, 6.4, 10.4)], { role: 'bad' }),
    ring(X0, XE - X0 - 3, [[0.8, 5.6]], 'ok'),
    ring(XE + 3, X1 - XE - 3, [[6.8, 11.4]], 'bad'),
  );
  return f;
}

export default [graph, surface, exception];
