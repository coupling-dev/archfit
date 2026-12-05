// The user guide figures: where Archfit runs, the work loop, a record, and a request.

import { Fig, tw } from './kit.mjs';

// ------------------------------------------------------------------ overview
function overview() {
  const f = new Fig({
    file: 'user-guide-overview',
    title: 'Where Archfit runs',
    desc: 'Archfit runs in three places with one policy. On your machine, an author or a coding agent runs archfit rules, can, check, and request. On a pull request, the Archfit Action runs the same check, and the Archfit App shows the archfit/gate check and a comment. In the App, an owner answers a request, and the App merges the policy change. Every check reads .archfit.yaml on the default branch. Only owners change it.',
    h: 420,
  });
  f.stage();
  const COL = [28, 360, 692];
  const W = 280;
  const TOP = 56;
  const H = 222;
  f.add(
    f.text(COL[0], 40, 'ON YOUR MACHINE', { cls: 'cap' }),
    f.text(COL[1], 40, 'ON THE PULL REQUEST', { cls: 'cap' }),
    f.text(COL[2], 40, 'IN THE APP', { cls: 'cap' }),
  );
  COL.forEach((x) => f.add(f.rect(x, TOP, W, H, 'card', { r: 14 })));

  // column 1: the author
  f.add(f.node(COL[0] + 16, 72, W - 32, 56, { icon: 'user', title: 'Author or agent', sub: 'in a checkout' }));
  const cmds = [['archfit rules', 'archfit can'], ['archfit check', 'archfit request']];
  cmds.forEach((row, r) => {
    let x = COL[0] + 16;
    for (const c of row) {
      const chip = f.chip(x, 146 + r * 34, c, { mono: true, role: 'engine' });
      f.add(chip.svg);
      x += chip.w + 8;
    }
  });
  f.add(f.text(COL[0] + 16, 254, 'Each answer comes before you push.', { cls: 't3 mu', maxW: W - 32 }));

  // column 2: the pull request
  f.add(
    f.node(COL[1] + 16, 72, W - 32, 56, { icon: 'cube', role: 'engine', title: 'Archfit Action', sub: 'runs the same check' }),
    f.arrow([[COL[1] + W / 2, 128], [COL[1] + W / 2, 156]]),
    f.node(COL[1] + 16, 158, W - 32, 56, { icon: 'shield', role: 'app', title: 'Archfit App', sub: 'archfit/gate and a comment' }),
    f.text(COL[1] + 16, 254, 'Advisory, or required by a ruleset.', { cls: 't3 mu', maxW: W - 32 }),
  );

  // column 3: the owner
  f.add(f.node(COL[2] + 16, 72, W - 32, 56, { icon: 'user', role: 'app', title: 'Owner', sub: 'answers each request' }));
  let x = COL[2] + 16;
  for (const [label, role] of [['allow', 'ok'], ['allow until a date', 'ok']]) {
    const chip = f.chip(x, 146, label, { role });
    f.add(chip.svg);
    x += chip.w + 8;
  }
  f.add(f.chip(COL[2] + 16, 180, 'reject', { role: 'bad' }).svg);
  f.add(f.text(COL[2] + 16, 254, 'The App merges the policy change.', { cls: 't3 mu', maxW: W - 32 }));

  // flows between the columns
  f.add(
    f.arrow([[COL[0] + W, 100], [COL[1], 100]]),
    f.text((COL[0] + W + COL[1]) / 2, 92, 'push', { cls: 't3 mu', anchor: 'middle' }),
    f.arrow([[COL[1] + W, 186], [COL[2], 186]], { role: 'app' }),
    f.text((COL[1] + W + COL[2]) / 2, 178, 'request', { cls: 't3 mu', anchor: 'middle' }),
  );

  // the policy
  const PY = 326;
  f.add(
    f.node(28, PY, 944, 60, { icon: 'lock', role: 'app', title: 'The policy: .archfit.yaml on the default branch', sub: 'Every check reads this policy. Only owners change it.' }),
    f.arrow([[COL[0] + W / 2, PY], [COL[0] + W / 2, TOP + H]], { role: 'app', dash: true }),
    f.text(COL[0] + W / 2 + 10, 308, 'reads', { cls: 't3 mu' }),
    f.arrow([[COL[1] + W / 2, PY], [COL[1] + W / 2, TOP + H]], { role: 'app', dash: true }),
    f.text(COL[1] + W / 2 + 10, 308, 'reads', { cls: 't3 mu' }),
    f.arrow([[COL[2] + W / 2, TOP + H], [COL[2] + W / 2, PY]], { role: 'app' }),
    f.text(COL[2] + W / 2 + 10, 308, 'changes', { cls: 't3 mu' }),
    f.text(500, 408, 'The same tree, policy, engine version, and date give the same result in each place.', { cls: 't3 fa', anchor: 'middle' }),
  );
  return f;
}

// ---------------------------------------------------------------------- loop
function loop() {
  const f = new Fig({
    file: 'user-guide-loop',
    title: 'The work loop for one change',
    desc: 'The work loop. 1, archfit rules shows the rules. 2, archfit can asks before a new dependency. 3, edit the code. 4, archfit check gives the status. Then do what next: says. pass: done. fail with next: fix the code: edit again. fail with next: archfit request: ask an owner, then wait or do other work. unknown: do the step that next: names, then check again.',
    h: 380,
  });
  f.stage();
  const Y = 148;
  const H = 64;
  const W = 150;
  const S = [
    { x: 28, title: 'archfit rules', sub: 'the rules that apply', mono: true },
    { x: 206, title: 'archfit can A B', sub: 'before a dependency', mono: true },
    { x: 384, title: 'Edit the code', sub: 'you or the agent', dash: true },
    { x: 562, title: 'archfit check', sub: 'the status and next:', mono: true },
  ];
  f.add(
    f.text(28, 40, 'EACH CHANGE, BY AN AUTHOR OR AN AGENT', { cls: 'cap' }),
    f.text(772, 40, 'THEN DO WHAT NEXT: SAYS', { cls: 'cap' }),
  );
  S.forEach((s, i) => {
    f.add(
      f.rect(s.x, Y, W, H, s.dash ? 'card dash' : 's-engine'),
      f.text(s.x + 16, Y + 28, s.title, { cls: `t2 b${s.mono ? ' m' : ''}`, maxW: W - 26 }),
      f.text(s.x + 16, Y + 47, s.sub, { cls: 't3 mu', maxW: W - 26 }),
      f.badge(s.x + 2, Y + 2, i + 1, 'engine'),
    );
    if (i < S.length - 1) f.add(f.arrow([[s.x + W, Y + H / 2], [S[i + 1].x, Y + H / 2]]));
  });

  // outcomes on the right
  const OX = 772;
  const OW = 200;
  const out = (y, pill, role, line, sub) => {
    const pw = Math.ceil(tw(pill, 13, { bold: true })) + 24;
    return [
      f.rect(OX, y, OW, H, `s-${role}`),
      f.pill(OX + 14, y + 12, pw, 22, pill, role),
      f.rich(OX + 14 + pw + 8, y + 28, line, { cls: 't3', maxW: OW - pw - 34 }),
      f.text(OX + 14, y + 52, sub, { cls: 't3 mu', maxW: OW - 28 }),
    ].join('');
  };
  f.add(
    out(60, 'pass', 'ok', [['b k-ok', 'done']], 'Push, or open the pull request.'),
    out(Y, 'fail', 'bad', [['m', 'archfit request']], 'Ask an owner. Then wait.'),
    f.arrow([[S[3].x + W, Y + H / 2 - 12], [742, Y + H / 2 - 12], [742, 92], [OX, 92]], { role: 'ok' }),
    f.arrow([[S[3].x + W, Y + H / 2], [OX, Y + H / 2]], { role: 'bad' }),
    f.arrow([[OX + OW / 2, Y + H], [OX + OW / 2, 248]], { role: 'bad' }),
    f.rect(OX, 250, OW, 56, 'card dash'),
    f.text(OX + 14, 274, 'Do other work', { cls: 't2 b', maxW: OW - 28 }),
    f.text(OX + 14, 292, 'while the owner answers', { cls: 't3 mu', maxW: OW - 28 }),
  );

  // the two loops under the steps
  const c3 = S[2].x + W / 2;
  f.add(
    f.arrow([[S[3].x + 40, Y + H], [S[3].x + 40, 266], [c3, 266], [c3, Y + H]], { role: 'bad', r: 10 }),
    f.rich((S[3].x + 40 + c3) / 2, 288, [['b k-bad', 'fail'], ['mu', ' · '], ['m', 'next: fix the code']], { cls: 't3', anchor: 'middle' }),
    f.arrow([[S[3].x + 118, Y + H], [S[3].x + 118, 318], [S[3].x + 80, 318], [S[3].x + 80, Y + H]], { role: 'warn', r: 10 }),
    f.rich(S[3].x + 100, 340, [['b k-warn', 'unknown'], ['mu', ' · do the step that '], ['m', 'next:'], ['mu', ' names']], { cls: 't3', anchor: 'middle' }),
    f.text(500, 368, 'For coding agents, the hooks run steps 2 and 4.', { cls: 't3 fa', anchor: 'middle' }),
  );
  return f;
}

// -------------------------------------------------------------------- record
function record() {
  const f = new Fig({
    file: 'user-guide-record',
    title: 'The lines of a record',
    desc: 'A record of archfit check with each line labeled. orders/orders.go:5: coupling: orders -> billing/ledger is past the surface gives the place, the rule, and the error. why: gives the reason for the rule. balance: 2/10 (min 7): intrusive, billing is high gives the score, the minimum, the strength, and the target with its volatility. surface: billing/api (public) gives what the target lets other modules use. next: gives the one step to do. archfit: fail, 1 error gives the status and the number of errors.',
    h: 372,
  });
  f.kfRules.push(
    '.fig .term{fill:#0d1117;stroke:#30363d;stroke-width:1.25}',
    '.fig .tx{fill:#e6edf3}',
    '.fig .tk{fill:#8b949e}',
    '.fig .tn{fill:#79c0ff}',
    '.fig .tr{fill:#ff7b72;font-weight:600}',
    '.fig .tl{fill:#8b949e;font-size:11px;font-weight:600;letter-spacing:.08em}',
    '.fig .br{fill:none;stroke:#6e7681;stroke-width:1.25}',
  );
  f.stage();
  const T = { x: 28, y: 40, w: 664, h: 296 };
  const X = T.x + 22;
  const CW = 12 * 0.62; // mono advance at 12px
  f.add(f.rect(T.x, T.y, T.w, T.h, 'term', { r: 12 }));
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => f.add(`<circle cx="${T.x + 20 + i * 16}" cy="${T.y + 18}" r="5" fill="${c}"/>`));

  // line 1 with brackets over its three parts
  const L1 = 116;
  const parts = [
    ['orders/orders.go:5', 'WHERE', 'tx'],
    [': ', null, 'tk'],
    ['coupling', 'RULE', 'tn'],
    [': ', null, 'tk'],
    ['orders -> billing/ledger is past the surface', 'WHAT IS WRONG', 'tx'],
  ];
  let cx = X;
  for (const [s, label] of parts) {
    const w = s.length * CW;
    if (label) {
      f.add(
        `<path class="br" d="M${cx + 1} ${L1 - 22}v-5h${w - 2}v5"/>`,
        f.text(cx + w / 2, L1 - 34, label, { cls: 'tl', anchor: 'middle' }),
      );
    }
    cx += w;
  }
  f.add(f.rich(X, L1, parts.map(([s, , c]) => [`m ${c}`, s]), { cls: 't3' }));

  const rows = [
    { y: 152, key: 'why:', val: 'new knowledge across a module boundary needs a balance of at least 7', note: ['The reason for the rule.'] },
    { y: 188, key: 'balance:', val: '2/10 (min 7): intrusive, billing is high', note: ['The score and the minimum, the strength', 'of the use, the target and its volatility.'] },
    { y: 224, key: 'surface:', val: 'billing/api (public)', note: ['What the target lets other modules use.'] },
    { y: 260, key: 'next:', val: 'use the surface, or: archfit request -m "<why …>"', note: ['The one step to do. Do it.'], hot: true },
    { y: 304, key: 'archfit:', val: 'fail, 1 error', note: ['The status and the number of errors.', 'It comes last.'], status: true },
  ];
  const NX = 724;
  for (const r of rows) {
    const indent = r.status ? '' : '  ';
    f.add(f.rich(X, r.y, [['m tk', indent + r.key + ' '], [`m ${r.status ? 'tr' : r.hot ? 'tn' : 'tx'}`, r.val]], { cls: 't3' }));
    const ly = r.y - 4;
    f.add(
      `<path class="hair" d="M${T.x + T.w - 8} ${ly}H${NX - 8}"/>`,
      `<circle cx="${NX - 8}" cy="${ly}" r="2.5" class="f-n"/>`,
      f.lines(NX, r.y - (r.note.length > 1 ? 7 : 0), r.note, { cls: 't3', lh: 15, maxW: 972 - NX }),
    );
  }
  f.add(f.text(500, 360, 'One block for each error, then the status line. The record goes to stdout.', { cls: 't3 fa', anchor: 'middle' }));
  return f;
}

// ------------------------------------------------------------------- request
function request() {
  const f = new Fig({
    file: 'user-guide-request',
    title: 'A request on a pull request, from the author to the owner',
    desc: 'A request on a pull request, from the author to the owner. The author pushes the pull request. The Action runs the check, and the App shows archfit/gate: fail with next: archfit request. The author runs archfit request or comments /archfit request. The App opens a request issue, and the check is waiting. The owner answers in the App: allow, or reject. After allow, the App merges the policy change and runs the check again, and archfit/gate passes. After reject, the author fixes the code.',
    h: 404,
  });
  f.stage();
  const LANES = [
    { icon: 'user', role: 'n', name: 'Author', sub: 'or agent' },
    { icon: 'pr', role: 'engine', name: 'Pull request', sub: 'Action and App' },
    { icon: 'user', role: 'app', name: 'Owner', sub: 'in the App' },
  ];
  const STEPS = [
    { lane: 0, title: 'Push the change', sub: [['', 'open a pull request']] },
    { lane: 1, title: 'Check fails', sub: [['', 'next: asks an owner']], pill: ['fail', 'bad'] },
    { lane: 0, title: 'Ask an owner', sub: [['m', 'archfit request']] },
    { lane: 1, title: 'Request issue', sub: [['', 'the check waits']], pill: ['waiting', 'app'] },
    { lane: 2, title: 'Owner answers', sub: [['', 'allow, or reject']] },
    { lane: 1, title: 'Check runs again', sub: [['', 'under the new policy']], pill: ['pass', 'ok'] },
  ];
  const laneTop = (i) => 40 + 104 * i;
  const CARD = { w: 148, h: 64 };
  const cxOf = (k) => 266 + 124 * k;
  const cardTop = (s) => laneTop(s.lane) + 16;

  LANES.forEach((l, i) => {
    const y = laneTop(i);
    f.add(
      f.rect(28, y, 944, 96, 'card', { r: 14 }),
      `<path d="M178 ${y + 12}V${y + 84}" class="hair"/>`,
      f.rect(44, y + 30, 36, 36, l.role === 'n' ? 'well' : `s-${l.role}`, { r: 9 }),
      f.icon(l.icon, 52, y + 38, 20, l.role),
      f.text(92, y + 46, l.name, { cls: 't2 b', maxW: 84 }),
      f.text(92, y + 63, l.sub, { cls: 't3 mu', maxW: 84 }),
    );
  });

  STEPS.slice(0, -1).forEach((a, k) => {
    const b = STEPS[k + 1];
    const ya = cardTop(a) + CARD.h / 2;
    const yb = b.lane > a.lane ? cardTop(b) : cardTop(b) + CARD.h;
    const role = b.lane === 2 || a.lane === 2 ? 'app' : 'n';
    f.add(f.arrow([[cxOf(k) + CARD.w / 2, ya], [cxOf(k + 1), ya], [cxOf(k + 1), yb]], { role, r: 10 }));
  });

  STEPS.forEach((s, k) => {
    const x = cxOf(k) - CARD.w / 2;
    const y = cardTop(s);
    const role = s.lane === 1 ? 'engine' : s.lane === 2 ? 'app' : 'n';
    f.add(
      f.rect(x, y, CARD.w, CARD.h, role === 'n' ? 'card' : `s-${role}`),
      f.text(x + 16, y + 27, s.title, { cls: 't2 b', maxW: CARD.w - 28 }),
      f.rich(x + 16, y + 46, s.sub, { cls: 't3 mu', maxW: CARD.w - 28 }),
      f.badge(x + 2, y + 2, k + 1, role === 'app' ? 'app' : 'engine'),
    );
    if (s.pill) {
      const pw = Math.ceil(tw(s.pill[0], 13, { bold: true })) + 24;
      f.add(f.pill(x + CARD.w - pw - 4, y - 11, pw, 22, s.pill[0], s.pill[1]));
    }
  });

  f.add(
    f.rich(500, 380, [['fa', 'After '], ['b k-bad', 'reject'], ['fa', ', the author fixes the code and pushes again. Only the App sets '], ['m fa', 'waiting'], ['fa', '.']], { cls: 't3', anchor: 'middle' }),
  );
  return f;
}

export default [overview, loop, record, request];
