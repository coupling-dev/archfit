// Figures for a new user of the open beta: how a check fails, what a policy
// file means, and what needs an account.
//
// The records in the first figure are output of `archfit check`: the graph
// record from a clone of the spotinfo repository with one forbidden import,
// the coupling record from README.md, and the unknown record from a TypeScript
// repository checked with ast-grep off the PATH. The policy in the second
// figure loads with `archfit rules`. The third figure follows README.md,
// docs/user-guide.md, and the Archfit App and Action docs on their main branch.

import { Fig } from './kit.mjs';

const pre = (s) => s.replace('<text ', '<text xml:space="preserve" ');

// ----------------------------------------------------------------- outcomes
function checkOutcomes() {
  const f = new Fig({
    file: 'user-guide-outcomes',
    title: 'Why a check fails, and what to do',
    desc: 'Three records of archfit check, one in each row. A graph error: the dependency is not in depends_on, so nobody allowed it, even though the balance can be 9 out of 10. Ask an owner with archfit request, or remove the import. A coupling error: a use past the surface of the target, with balance 2 out of 10 and a minimum of 7. Use the surface, or ask an owner. An unknown result: Archfit cannot judge, for example because a tool is missing. It is not a pass. Do the step that next: names.',
    h: 810,
  });
  f.stage();
  f.add(f.text(40, 40, 'THREE RECORDS OF ARCHFIT CHECK', { cls: 'cap' }));

  const X = 12;
  const W = 976;
  const row = (y, o) => {
    const lines = o.lines;
    const wellH = lines.length * 19 + 18;
    const H = 20 + 28 + 26 + wellH + 40;
    const wx = X + 20;
    const ww = W - 40;
    const out = [f.rect(X, y, W, H, 'card', { r: 14 })];
    out.push(f.pill(wx, y + 16, o.pw, 26, o.pill, o.role, { glyph: o.glyph }));
    out.push(f.text(wx + o.pw + 14, y + 34, o.title, { cls: 't1', maxW: W - o.pw - 70 }));
    out.push(f.text(wx, y + 62, o.why, { cls: 't2 mu', maxW: ww }));
    const wy = y + 76;
    out.push(f.rect(wx, wy, ww, wellH, 'well', { r: 10 }));
    lines.forEach(([cls, s], i) => out.push(pre(f.text(wx + 16, wy + 23 + i * 19, s, { cls: `t2 m ${cls}`.trim(), maxW: ww - 32 }))));
    out.push(
      f.icon('next', wx, wy + wellH + 12, 20, o.role),
      f.rich(wx + 30, wy + wellH + 27, o.todo, { cls: 't2', maxW: ww - 30 }),
    );
    return { svg: out.join(''), H };
  };

  const rows = [
    {
      pill: 'fail', role: 'bad', glyph: 'cross', pw: 74,
      title: 'graph: nobody allowed this dependency',
      why: 'The dependency is not in depends_on. The balance can be 9/10 and the check still fails.',
      lines: [
        ['', 'internal/feedcache/cache.go:20: graph: feedcache -> cloud is not an allowed dependency'],
        ['mu', '  why: a new dependency between modules needs an owner'],
        ['mu', '  balance: 9/10 (min 7): contract, cloud is high'],
        ['k-engine b', '  next: archfit request -m "<why you need it>"     (do not copy the code)'],
        ['k-bad b', 'archfit: fail, 1 error'],
      ],
      todo: [['b', 'Ask an owner'], ['', ' with archfit request, or remove the import.']],
    },
    {
      pill: 'fail', role: 'bad', glyph: 'cross', pw: 74,
      title: 'coupling: a use past the surface',
      why: 'The code uses a part that the target keeps inside. The balance is below the minimum.',
      lines: [
        ['', 'internal/config/views.go:4: coupling: policy-config-adapter -> internal/assessment/score is past the surface'],
        ['mu', '  why: new knowledge across a module boundary needs a balance of at least 7'],
        ['mu', '  balance: 2/10 (min 7): intrusive, assessment-repair is high'],
        ['mu', '  surface: internal/assessment/finding (public)'],
        ['k-engine b', '  next: use the surface, or: archfit request -m "<why score belongs to the surface>"'],
        ['k-bad b', 'archfit: fail, 1 error'],
      ],
      todo: [['b', 'Use the surface'], ['', ' that the record names, or ask an owner with archfit request.']],
    },
    {
      pill: 'unknown', role: 'warn', glyph: 'question', pw: 108,
      title: 'unknown: Archfit cannot judge this change',
      why: 'A tool is missing, or an import does not resolve. This is not a fail, and it is never a pass.',
      lines: [
        ['', 'tool: ast-grep is not installed; it reads the literals of typescript'],
        ['mu', '  why: a tool the check needs is missing, so some files are not read'],
        ['k-engine b', '  next: install ast-grep: https://github.com/coupling-dev/archfit/blob/main/docs/languages.md#install-analyzers'],
        ['k-warn b', 'archfit: unknown, no verdict'],
      ],
      todo: [['b', 'Do the step that next: names'], ['', ', then run archfit check again.']],
    },
  ];

  let y = 60;
  for (const r of rows) {
    const { svg, H } = row(y, r);
    f.add(svg);
    y += H + 14;
  }
  f.add(f.text(500, y + 8, 'Records of archfit check. Lines that do not help this page are left out.', { cls: 't3 fa', anchor: 'middle' }));
  if (y + 24 > f.h) throw new Error(`user-guide-outcomes: content ends at ${y + 24}, h is ${f.h}`);
  return f;
}

// ------------------------------------------------------------ policy + map
function policyLabelled() {
  const f = new Fig({
    file: 'examples-policy',
    title: 'A policy file, and the module map it declares',
    desc: 'A short .archfit.yaml on the left and the module map it declares on the right. The policy has version 1, one owner, gate advisory, and three modules: httpapi, orders, and billing. The map shows httpapi using orders, and orders using billing/api, which billing lists as public. billing/ledger is inside billing, so other modules may not use it. Six numbered keys explain the effect of owners, gate, paths, depends_on, public, and volatility.',
    h: 574,
  });
  f.stage();
  f.add(
    f.text(40, 40, 'THE POLICY: .archfit.yaml', { cls: 'cap' }),
    f.text(488, 40, 'THE MODULE MAP IT DECLARES', { cls: 'cap' }),
  );

  // left: the file
  const LX = 24;
  const LY = 56;
  const LW = 424;
  const lh = 22;
  const yaml = [
    ['version: 1'],
    ['owners: [your-login]', 1],
    ['gate: advisory', 2],
    ['modules:'],
    ['  httpapi:'],
    ['    paths: [httpapi/**]', 3],
    ['    depends_on: [orders]', 4],
    ['  orders:'],
    ['    paths: [orders/**]'],
    ['    depends_on: [billing]'],
    ['  billing:'],
    ['    paths: [billing/**]'],
    ['    public: [billing/api]', 5],
    ['    volatility: high', 6],
  ];
  const LH = yaml.length * lh + 28;
  f.add(f.rect(LX, LY, LW, LH, 'card', { r: 14 }));
  yaml.forEach(([s, n], i) => {
    const y = LY + 30 + i * lh;
    const key = s.match(/^(\s*)([a-z_]+:)(.*)$/);
    f.add(pre(f.rich(LX + 20, y, [['k-engine b', `${key[1]}${key[2]}`], ['', key[3]]], { cls: 't2 m', maxW: LW - 70 })));
    if (n) f.add(f.badge(LX + LW - 28, y - 4.5, n, 'engine'));
  });
  const ny = LY + LH + 16;
  f.add(
    f.node(LX, ny, LW, 56, { icon: 'terminal', role: 'engine', title: 'archfit rules orders/orders.go', sub: 'shows what the policy means for one file', mono: true }),
  );

  // right: the map
  const PX = 464;
  const PY = 56;
  const PW = 512;
  f.add(f.rect(PX, PY, PW, 232, 'card', { r: 14 }));
  const B = { x: 768, y: 72, w: 192, h: 200 };
  const rowX = B.x + 12;
  const rowW = B.w - 24;
  const api = { y: B.y + 76, h: 54 };
  const led = { y: B.y + 138, h: 54 };
  const O = { x: 624, w: 104, h: 64 };
  O.y = api.y + api.h / 2 - O.h / 2;
  const H = { x: 480, w: 104, h: 64, y: O.y };

  const vol = f.chip(0, 0, 'volatility: high', { role: 'warn', mono: true });
  f.add(
    f.rect(H.x, H.y, H.w, H.h, 'card'),
    f.text(H.x + 14, H.y + 28, 'httpapi', { cls: 't1 m', maxW: H.w - 20 }),
    f.text(H.x + 14, H.y + 49, 'httpapi/**', { cls: 't2 m mu', maxW: H.w - 20 }),
    f.badge(H.x + H.w - 2, H.y + 2, 3, 'engine'),
    f.rect(O.x, O.y, O.w, O.h, 'card'),
    f.text(O.x + 14, O.y + 28, 'orders', { cls: 't1 m', maxW: O.w - 20 }),
    f.text(O.x + 14, O.y + 49, 'orders/**', { cls: 't2 m mu', maxW: O.w - 20 }),
    f.rect(B.x, B.y, B.w, B.h, 'card', { r: 14 }),
    f.text(B.x + 16, B.y + 30, 'billing', { cls: 't1 m' }),
    f.text(B.x + B.w - 16, B.y + 30, 'billing/**', { cls: 't2 m mu', anchor: 'end', maxW: 100 }),
    `<g transform="translate(${B.x + 16} ${B.y + 42})">${vol.svg}</g>`,
    f.badge(B.x + 16 + vol.w + 18, B.y + 54, 6, 'engine'),
    f.rect(rowX, api.y, rowW, api.h, 's-engine', { r: 10 }),
    f.text(rowX + 14, api.y + 22, 'billing/api', { cls: 't2 b m' }),
    f.text(rowX + 14, api.y + 42, 'public: others may use', { cls: 't2 k-engine', maxW: rowW - 24 }),
    f.badge(rowX + rowW - 2, api.y + 2, 5, 'engine'),
    f.rect(rowX, led.y, rowW, led.h, 'card dash', { r: 10 }),
    f.text(rowX + 14, led.y + 22, 'billing/ledger', { cls: 't2 b m' }),
    f.text(rowX + 14, led.y + 42, 'inside: not public', { cls: 't2 mu', maxW: rowW - 24 }),
    // allowed use, and a use past the surface
    f.arrow([[H.x + H.w, H.y + H.h / 2], [O.x - 2, O.y + O.h / 2]], { role: 'ok' }),
    f.badge((H.x + H.w + O.x) / 2, O.y + O.h / 2 + 18, 4, 'engine'),
    f.arrow([[O.x + O.w, O.y + O.h / 2], [rowX - 2, api.y + api.h / 2]], { role: 'ok' }),
    f.arrow([[O.x + O.w, O.y + O.h - 12], [O.x + O.w + 20, O.y + O.h - 12], [O.x + O.w + 20, led.y + led.h / 2], [rowX - 2, led.y + led.h / 2]], { role: 'bad', dash: true }),
  );

  // legend
  const GY = 304;
  f.add(f.rect(PX, GY, PW, 246, 'card', { r: 14 }));
  const keys = [
    ['owners', 'who decides a change to the policy'],
    ['gate', 'advisory reports; required blocks a merge'],
    ['paths', 'which files belong to the module'],
    ['depends_on', 'which modules this one may use'],
    ['public', 'what other modules may use'],
    ['volatility', 'how often the module changes'],
  ];
  keys.forEach(([k, effect], i) => {
    const y = GY + 30 + i * 33;
    f.add(
      f.badge(PX + 28, y - 4.5, i + 1, 'engine'),
      f.text(PX + 50, y, k, { cls: 't2 b m k-engine' }),
      f.text(PX + 164, y, effect, { cls: 't2', maxW: PW - 180 }),
    );
  });
  f.add(f.text(PX + 28, GY + 246 - 12, 'Green arrow: allowed. Dashed red arrow: past the surface.', { cls: 't3 fa', maxW: PW - 40 }));
  return f;
}

// -------------------------------------------------------------------- access
function access() {
  const f = new Fig({
    file: 'user-guide-access',
    title: 'What you can use with no account, and what needs the beta',
    desc: 'Two columns. With no account you get the Archfit CLI on your machine: check, can, report, replay, and the agent hooks. You also get the GitHub Action without the App: the job result shows in Actions, and there is no archfit/gate check. With a beta account you get the Archfit App, named Archfit Review on GitHub: the archfit/gate check, owner requests and answers on pull requests, and a required check through a branch ruleset. To start, request admission, install the App, and let the first owner register a passkey.',
    h: 516,
  });
  f.stage();
  f.add(
    f.text(40, 40, 'NO ACCOUNT', { cls: 'cap' }),
    f.text(522, 40, 'NEEDS THE BETA', { cls: 'cap' }),
  );
  const W = 470;
  const L = 24;
  const R = 506;
  const Y = 56;
  const CH = 440;
  f.add(f.rect(L, Y, W, CH, 'card', { r: 14 }), f.rect(R, Y, W, CH, 'card', { r: 14 }));

  // left column
  const kv = (x, y, k, v, maxW) => f.text(x, y, k.trim(), { cls: 't2 b m k-engine' }) + f.text(x + 76, y, v, { cls: 't2', maxW: maxW - 76 });
  f.add(
    f.text(L + 20, Y + 34, 'Works in your checkout and in your own CI', { cls: 't1', maxW: W - 40 }),
    f.node(L + 16, Y + 56, W - 32, 56, { icon: 'terminal', role: 'engine', title: 'The CLI on your machine', sub: 'Install it, then run it in a checkout' }),
    kv(L + 24, Y + 140, 'check ', 'the status of a change', W - 48),
    kv(L + 24, Y + 164, 'can   ', 'ask before a new dependency', W - 48),
    kv(L + 24, Y + 188, 'report', 'check the current tree', W - 48),
    kv(L + 24, Y + 212, 'replay', "apply today's policy to past changes", W - 48),
    f.text(L + 24, Y + 236, 'hooks', { cls: 't2 b m k-engine' }), f.text(L + 100, Y + 236, 'init writes hooks for coding agents', { cls: 't2', maxW: W - 124 }),
    f.node(L + 16, Y + 272, W - 32, 56, { icon: 'cube', role: 'engine', title: 'The GitHub Action, without the App', sub: 'A workflow in your repository' }),
    f.text(L + 24, Y + 356, 'The job result shows in Actions.', { cls: 't2', maxW: W - 48 }),
    f.text(L + 24, Y + 380, 'The job fails unless the result is pass.', { cls: 't2', maxW: W - 48 }),
    f.rich(L + 24, Y + 404, [['b', 'Not included: '], ['m', 'archfit/gate'], ['', ' check, owner requests.']], { cls: 't2', maxW: W - 48 }),
  );

  // right column
  const step = (y, n, s) => [f.badge(R + 34, y - 4.5, n, 'app'), f.text(R + 56, y, s, { cls: 't2', maxW: W - 80 })].join('');
  f.add(
    f.text(R + 20, Y + 34, 'Admission is for one GitHub account', { cls: 't1', maxW: W - 40 }),
    f.node(R + 16, Y + 56, W - 32, 56, { icon: 'shield', role: 'app', title: 'The Archfit App', sub: 'On GitHub it is named "Archfit Review"' }),
    f.rich(R + 24, Y + 140, [['b m k-app', 'archfit/gate'], ['', ' check on each pull request']], { cls: 't2', maxW: W - 48 }),
    f.text(R + 24, Y + 164, 'Owner requests and answers on pull requests', { cls: 't2', maxW: W - 48 }),
    f.text(R + 24, Y + 188, 'A required check, through a branch ruleset', { cls: 't2', maxW: W - 48 }),
    f.text(R + 20, Y + 238, 'TO START', { cls: 'cap' }),
    step(Y + 270, 1, 'Request admission for your account'),
    step(Y + 304, 2, 'Install the App on the repository'),
    step(Y + 338, 3, 'The first owner registers a passkey'),
    f.text(R + 24, Y + 404, 'An author needs no sign-in and no passkey.', { cls: 't2 mu', maxW: W - 48 }),
  );
  return f;
}

export default [checkOutcomes, policyLabelled, access];
