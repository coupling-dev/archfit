// The figures of docs/commands.md: the command map, the base of a check, the
// request decision, the setup steps, and the hook events. Facts come from
// cmd/archfit (request.go, hook.go, setup.go), internal/application/changecheck,
// internal/application/request, internal/application/setup, and
// internal/history/github/sender.go.

import { Fig, wrap } from './kit.mjs';

const leg = (pts, t0, t1) => ({ pts, t0, t1 });

// ------------------------------------------------------------------ 1 map

function map() {
  const f = new Fig({
    file: 'commands-map',
    title: 'Which archfit command to run, and when',
    desc: 'Once for each repository, you run archfit setup for GitHub checks, or archfit init for a local policy. Then you run archfit doctor --fix to install the tools and hooks. For each change, you run rules, then can, then you edit the code, then check. A pass means you are done. A fail or an unknown gives a next line. You fix the code, or you run request to ask an owner, and then status. Owners run report, replay, and rules --graph at any time.',
    h: 540,
    loop: 14,
  });
  f.stage();

  const X = 190;
  // band rails
  f.add(
    f.lines(36, 76, ['ONCE PER', 'REPOSITORY'], { cls: 'cap', lh: 15 }),
    f.text(36, 232, 'EACH CHANGE', { cls: 'cap' }),
    f.text(36, 250, 'author or agent', { cls: 't3 mu' }),
    f.text(36, 476, 'OWNERS', { cls: 'cap' }),
    f.text(36, 494, 'any time', { cls: 't3 mu' }),
    `<path d="M24 170H976M24 446H976" class="hair"/>`,
  );

  // band 1
  const setup = { x: X, y: 34, w: 250, h: 52 };
  const init = { x: X, y: 108, w: 250, h: 52 };
  const doc = { x: 520, y: 71, w: 250, h: 52 };
  f.add(
    f.arrow([[setup.x + setup.w, setup.y + 26], [480, setup.y + 26], [480, doc.y + 18], [doc.x, doc.y + 18]], { role: 'engine' }),
    f.arrow([[init.x + init.w, init.y + 26], [480, init.y + 26], [480, doc.y + 34]], { role: 'engine', head: false }),
    f.node(setup.x, setup.y, setup.w, setup.h, { role: 'engine', title: 'archfit setup', sub: 'checks on GitHub PRs', mono: true }),
    f.node(init.x, init.y, init.w, init.h, { role: 'engine', title: 'archfit init', sub: 'local policy, no GitHub', mono: true }),
    f.text(setup.x + setup.w / 2, 101, 'or', { cls: 't3 b mu', anchor: 'middle' }),
    f.node(doc.x, doc.y, doc.w, doc.h, { role: 'engine', title: 'archfit doctor --fix', sub: 'install the tools and hooks', mono: true }),
    f.lines(800, 90, ['Both write .archfit.yaml.', 'Read the policy before you', 'open a pull request.'], { cls: 't3 mu', lh: 16 }),
  );

  // band 2
  const W = 128;
  const xs = [190, 344, 498, 652, 820];
  const ws = [128, 128, 128, 140, 128];
  const y2 = 266;
  const H = 60;
  const mid = y2 + H / 2;
  f.add(
    f.text(xs[1] + W / 2, y2 - 11, 'hook: post-tool-use', { cls: 't3 m fa', anchor: 'middle' }),
    f.text(xs[3] + ws[3] / 2, y2 - 11, 'hooks: stop, pre-commit', { cls: 't3 m fa', anchor: 'middle' }),
    f.arrow([[xs[0] + W, mid], [xs[1], mid]]),
    f.arrow([[xs[1] + W, mid], [xs[2], mid]]),
    f.arrow([[xs[2] + W, mid], [xs[3], mid]]),
    f.arrow([[xs[3] + ws[3], mid], [xs[4], mid]], { role: 'ok' }),
    f.node(xs[0], y2, W, H, { role: 'engine', title: 'rules', sub: 'what applies', mono: true }),
    f.node(xs[1], y2, W, H, { role: 'engine', title: 'can A B', sub: 'may A use B?', mono: true }),
    f.rect(xs[2], y2, W, H, 'card dash'),
    f.text(xs[2] + 14, mid - 2, 'edit code', { cls: 't2 b' }),
    f.text(xs[2] + 14, mid + 15, 'you or the agent', { cls: 't3 mu' }),
    f.node(xs[3], y2, ws[3], H, { role: 'engine', title: 'check', sub: 'pass, fail, unknown', mono: true }),
    f.node(xs[4], y2, W, H, { role: 'ok', title: 'pass', sub: 'done' }),
  );

  // fail path
  const loop = [[xs[3] + 22, y2 + H], [xs[3] + 22, y2 + H + 28], [xs[2] + W / 2, y2 + H + 28], [xs[2] + W / 2, y2 + H]];
  const toReq = [[xs[3] + 82, y2 + H], [xs[3] + 82, 366]];
  const rq = { x: 700, y: 366, w: 124, h: 52 };
  const st = { x: 846, y: 366, w: 118, h: 52 };
  const toSt = [[rq.x + rq.w, rq.y + 26], [st.x, st.y + 26]];
  f.add(
    f.arrow(loop, { role: 'bad' }),
    f.text(684, y2 + H + 50, 'fail or unknown: do what next: says', { cls: 't3 mu', anchor: 'end', maxW: 240 }),
    f.arrow(toReq, { role: 'bad' }),
    f.text(xs[3] + 94, y2 + H + 28, 'fail', { cls: 't3 b k-bad' }),
    f.arrow(toSt, { role: 'app' }),
    f.node(rq.x, rq.y, rq.w, rq.h, { role: 'app', title: 'request', sub: 'ask an owner', mono: true }),
    f.node(st.x, st.y, st.w, st.h, { role: 'app', title: 'status', sub: 'wait for them', mono: true }),
    f.text(st.x + st.w / 2, 440, 'then check again', { cls: 't3 mu', anchor: 'middle' }),
  );

  // owners
  const y3 = 468;
  const oc = [
    [190, 250, 'report', 'state of the whole tree'],
    [470, 250, 'replay --last 30', 'recent changes, judged now'],
    [750, 214, 'rules --graph', 'the module graph'],
  ];
  for (const [x, w, t, s] of oc) f.add(f.node(x, y3, w, 52, { role: 'app', title: `archfit ${t}`, sub: s, mono: true }));

  // motion: init path, one change with a fail, then a pass
  f.add(
    f.packet([
      leg([[setup.x + setup.w, setup.y + 26], [480, setup.y + 26], [480, doc.y + 18], [doc.x, doc.y + 18]], 0.4, 1.6),
      leg([[xs[0] + W, mid], [xs[1], mid]], 2.4, 3.0),
      leg([[xs[1] + W, mid], [xs[2], mid]], 3.1, 3.7),
      leg([[xs[2] + W, mid], [xs[3], mid]], 3.8, 4.4),
      leg(loop, 5.2, 6.6),
      leg([[xs[2] + W, mid], [xs[3], mid]], 7.0, 7.6),
      leg([[xs[3] + ws[3], mid], [xs[4], mid]], 8.4, 9.2),
    ]),
    f.show([[4.4, 6.6]], f.rect(xs[3] - 4, y2 - 4, ws[3] + 8, H + 8, 'ring-bad', { r: 15 })),
    f.show([[8.2, 10.4]], f.rect(xs[4] - 4, y2 - 4, W + 8, H + 8, 'ring-ok', { r: 15 })),
    f.packet([leg(toReq, 10.8, 11.4), leg(toSt, 11.6, 12.4)], { role: 'app' }),
  );
  return f;
}

// --------------------------------------------------------- 2 base of check

function checkBase() {
  const f = new Fig({
    file: 'commands-check-base',
    title: 'The base of the change',
    desc: 'The check compares HEAD with a base. On a feature branch, the base is the merge base of HEAD and the target branch. On the tip of the target branch, the base is the first parent of HEAD, so the change is the last commit. On the first commit, the base is the empty tree, so the change is every file. Uncommitted edits are part of the change in all three cases.',
    h: 470,
    loop: 12,
  });
  f.stage();

  const RH = 122;
  const rows = [
    { y: 28, title: 'On a feature branch', l1: 'base: the merge base of HEAD', l2: 'and the target branch' },
    { y: 164, title: 'On the tip of the target branch', l1: 'base: the first parent of HEAD', l2: 'change: the last commit' },
    { y: 300, title: 'On the first commit', l1: 'base: the empty tree', l2: 'change: every file' },
  ];
  const commit = (x, y, kind = 'old') => {
    if (kind === 'base') return `<circle cx="${x}" cy="${y}" r="10" class="f-engine"/>`;
    if (kind === 'head') return `<circle cx="${x}" cy="${y}" r="10" class="card" style="stroke:var(--engine-solid);stroke-width:2.5"/>`;
    if (kind === 'empty') return `<circle cx="${x}" cy="${y}" r="10" class="card dash" style="stroke:var(--engine-solid);stroke-width:2"/>`;
    if (kind === 'change') return `<circle cx="${x}" cy="${y}" r="8" class="card" style="stroke:var(--engine-solid);stroke-width:2"/>`;
    return `<circle cx="${x}" cy="${y}" r="7" class="f-n"/>`;
  };
  const line = (pts, dash = false) => `<path d="M${pts.map((p) => p.join(' ')).join('L')}" class="l-n${dash ? ' dash' : ''}"/>`;
  const tag = (x, y, s, cls = 't3 m mu') => f.text(x, y, s, { cls, anchor: 'middle' });
  const label = (x, y, s) => tag(x, y, s, 't3 b k-engine');
  const zone = (x, y, w, h, lx) => [f.rect(x, y, w, h, 's-engine', { r: 14 }), f.text(lx, y + 16, 'the change', { cls: 't3 b k-engine' })];
  const wt = (x, y) => [
    f.rect(x, y, 142, 44, 'card dash', { r: 10 }),
    f.text(x + 71, y + 19, 'working tree', { cls: 't3 b', anchor: 'middle' }),
    f.text(x + 71, y + 35, 'uncommitted edits', { cls: 't3 mu', anchor: 'middle' }),
  ];

  const head = (r, i) => [
    f.rect(36, r.y, 928, RH, 'card'),
    f.badge(62, r.y + 30, i + 1),
    f.text(84, r.y + 35, r.title, { cls: 't1', maxW: 300 }),
    f.text(62, r.y + 68, r.l1, { cls: 't2 mu', maxW: 300 }),
    f.text(62, r.y + 86, r.l2, { cls: 't2 mu', maxW: 300 }),
  ];

  const paths = [];
  const scenes = [];

  // 1: feature branch
  {
    const r = rows[0];
    const my = r.y + 34;
    const fy = r.y + 86;
    const m = [420, 500, 580, 660];
    const f1 = 600;
    const f2 = 700;
    paths.push([[500, my], [f1, fy], [f2, fy], [790, fy]]);
    scenes.push([
      zone(556, fy - 32, 392, 64, f1 + 22),
      line([[400, my], [m[3], my]]),
      line([[m[1], my], [f1, fy]]),
      line([[f1, fy], [f2, fy]]),
      line([[f2 + 10, fy], [790, fy]], true),
      m.map((x, k) => commit(x, my, k === 1 ? 'base' : 'old')),
      commit(f1, fy, 'change'),
      commit(f2, fy, 'head'),
      label(m[1], my - 17, 'base'),
      tag(m[3], my - 17, 'origin/main'),
      tag(f2, fy + 28, 'HEAD'),
      wt(790, fy - 22),
    ]);
  }

  // 2: tip of the target branch
  {
    const r = rows[1];
    const my = r.y + 62;
    const x = [420, 500, 580, 670];
    paths.push([[580, my], [670, my], [790, my]]);
    scenes.push([
      zone(606, my - 34, 342, 68, 700),
      line([[400, my], [x[3], my]]),
      line([[x[3] + 10, my], [790, my]], true),
      commit(x[0], my), commit(x[1], my),
      commit(x[2], my, 'base'), commit(x[3], my, 'head'),
      label(x[2], my - 18, 'base'),
      tag(x[3], my + 30, 'HEAD, origin/main'),
      wt(790, my - 22),
    ]);
  }

  // 3: first commit
  {
    const r = rows[2];
    const my = r.y + 62;
    paths.push([[520, my], [620, my], [790, my]]);
    scenes.push([
      zone(596, my - 34, 352, 68, 656),
      line([[530, my], [610, my]], true),
      line([[630, my], [790, my]], true),
      commit(520, my, 'empty'), commit(620, my, 'head'),
      label(520, my - 18, 'base'),
      tag(520, my + 30, 'empty tree'),
      tag(620, my + 30, 'HEAD'),
      wt(790, my - 22),
    ]);
  }

  rows.forEach((r, i) => f.add(f.focus([[i * 4, i * 4 + 4]], [head(r, i), scenes[i]].flat().join(''), { lo: 0.45 })));
  f.add(
    f.packet(paths.map((p, i) => leg(p, i * 4 + 0.6, i * 4 + 3.0)), { role: 'engine' }),
  );
  return f;
}

// ---------------------------------------------------------------- 3 request

function request() {
  const f = new Fig({
    file: 'commands-request',
    title: 'What archfit request does',
    desc: 'The request command needs three things. It needs a current check or can result for this tree. It needs an error whose next line is archfit request. It needs a GitHub remote. If one is missing, the command exits 2. Without a GitHub remote, it prints the request for an owner. With one open pull request, it posts a comment and exits 0. With several open pull requests, it sends nothing and names them. With none, a can result opens an issue and a check result sends nothing.',
    h: 552,
    loop: 14,
  });
  f.stage();

  const A = { x: 36, w: 300 };
  const y0 = 28;
  const gy = [100, 190, 280, 370];
  const GH = 50;
  const cx = A.x + A.w / 2;

  f.add(
    f.node(A.x, y0, A.w, 46, { role: 'engine', title: 'archfit request -m "<why>"', mono: true }),
    f.text(372, y0 + 20, 'Reads the result of the last check or can.', { cls: 't3 mu' }),
    f.text(372, y0 + 37, 'You write only the reason.', { cls: 't3 mu' }),
  );

  // chain
  const chain = [[cx, y0 + 46]];
  const edge = (y1, y2, role = 'ok') => f.arrow([[cx, y1], [cx, y2]], { role });
  f.add(edge(y0 + 46, gy[0], 'engine'));
  for (let i = 0; i < 3; i++) f.add(edge(gy[i] + GH, gy[i + 1]), f.text(cx + 10, gy[i] + GH + 25, 'yes', { cls: 't3 b k-ok' }));

  const gates = [
    ['A current check or can result', '.archfit-cache/last.json', true],
    ['An error to ask about', 'its next: is archfit request', false],
    ['A GitHub remote', 'origin, or upstream of a fork', false],
    ['Open pull requests', 'for the current branch', false],
  ];
  gates.forEach(([t, s, mono], i) => f.add(f.node(A.x, gy[i], A.w, GH, { role: 'engine', title: t, sub: s, scls: `t3 mu${mono ? ' m' : ''}` })));

  // exits of the first three gates
  const exits = [
    ['run check or can again', 'The result is missing or old.'],
    ['nothing to ask', 'No error joins the request.'],
    ['prints the request', 'Show it to an owner.'],
  ];
  exits.forEach(([t, s], i) => {
    const y = gy[i] + GH / 2;
    f.add(
      f.arrow([[A.x + A.w, y], [372, y]], { role: 'warn' }),
      f.text(A.x + A.w + 8, y - 8, 'no', { cls: 't3 b k-warn' }),
      f.pill(372, y - 14, 96, 28, 'exit 2', 'warn', { glyph: 'question' }),
      f.text(484, y - 2, t, { cls: 't2 b', maxW: 300 }),
      f.text(484, y + 14, s, { cls: 't3 mu', maxW: 300 }),
    );
  });

  // outcomes of the fourth gate
  const R = { x: 520, w: 444, h: 44 };
  const ry = [338, 388, 438, 488];
  const outs = [
    ['one', 'ok', 'exit 0', 'posts a comment on it'],
    ['several', 'warn', 'exit 2', 'sends nothing, names them'],
    ['none, from can', 'ok', 'exit 0', 'opens an issue'],
    ['none, from check', 'warn', 'exit 2', 'sends nothing'],
  ];
  const g4 = [A.x + A.w, gy[3] + GH / 2];
  outs.forEach(([k, role, code, txt], i) => {
    const cy = ry[i] + R.h / 2;
    f.add(
      f.arrow([g4, [470, g4[1]], [470, cy], [R.x, cy]], { role: 'engine' }),
      f.rect(R.x, ry[i], R.w, R.h, `s-${role}`),
      f.text(R.x + 14, cy + 4.6, k, { cls: 't2 b', maxW: 118 }),
      f.pill(R.x + 146, cy - 14, 96, 28, code, role, { glyph: role === 'ok' ? 'check' : 'question' }),
      f.text(R.x + 258, cy + 4.6, txt, { cls: 't2', maxW: R.w - 258 - 8 }),
    );
  });
  f.add(f.text(A.x + A.w + 8, g4[1] - 8, 'yes', { cls: 't3 b k-ok' }));

  // motion: a request that posts a comment, then one that finds no remote
  const toG1 = [[cx, y0 + 46], [cx, gy[0]]];
  const down = (i) => [[cx, gy[i] + GH], [cx, gy[i + 1]]];
  const toOne = [g4, [470, g4[1]], [470, ry[0] + R.h / 2], [R.x, ry[0] + R.h / 2]];
  const noRemote = [[A.x + A.w, gy[2] + GH / 2], [372, gy[2] + GH / 2]];
  f.add(
    f.packet([leg(toG1, 0.4, 1.0), leg(down(0), 1.4, 2.0), leg(down(1), 2.4, 3.0), leg(down(2), 3.4, 4.0), leg(toOne, 4.4, 5.8)], { role: 'ok' }),
    f.show([[5.6, 8]], f.rect(R.x - 4, ry[0] - 4, R.w + 8, R.h + 8, 'ring-ok', { r: 15 })),
    f.packet([leg(toG1, 8.4, 9.0), leg(down(0), 9.4, 10.0), leg(down(1), 10.4, 11.0), leg(noRemote, 11.4, 12.2)], { role: 'warn' }),
    f.show([[12, 14]], f.rect(368, gy[2] + GH / 2 - 18, 400, 36, 'ring-warn', { r: 12 })),
  );
  return f;
}

// ------------------------------------------------------------------ 4 setup

function setup() {
  const f = new Fig({
    file: 'commands-setup',
    title: 'The steps of archfit setup',
    desc: 'Setup has six steps. In step 1, the command archfit setup writes the policy, the workflow, and the hooks. In step 2, you review the files. In step 3, the command archfit setup --publish commits the files, pushes the branch archfit/setup, and opens the pull request. In step 4, you install the App and read the archfit/gate check on the pull request. In step 5, you merge the pull request, and advisory checks start. In step 6, an admin can add a ruleset that requires archfit/gate, and then checks are required. You can run archfit setup again at any step.',
    h: 456,
    loop: 14,
  });
  f.stage();

  f.add(f.rich(36, 40, [['', 'Run '], ['m b', 'archfit setup'], ['', ' again at any step. It reads the state and prints one '], ['m b', 'next:'], ['', ' line.']], { cls: 't2 mu', maxW: 928 }));

  const W = 270;
  const H = 104;
  const cols = [36, 365, 694];
  const r1 = 76;
  const r2 = 232;
  const steps = [
    { n: 1, x: cols[0], y: r1, role: 'engine', who: 'THE CLI', t: 'archfit setup', mono: true, s: ['writes the policy,', 'the workflow and the hooks'] },
    { n: 2, x: cols[1], y: r1, role: 'app', who: 'YOU', t: 'Review the files', s: ['put your GitHub login', 'in owners'] },
    { n: 3, x: cols[2], y: r1, role: 'engine', who: 'THE CLI', t: 'setup --publish', mono: true, s: ['commits, pushes archfit/setup,', 'opens the pull request'] },
    { n: 4, x: cols[2], y: r2, role: 'app', who: 'YOU, ON GITHUB', t: 'Install the App', s: ['read archfit/gate on', 'the setup pull request'] },
    { n: 5, x: cols[1], y: r2, role: 'app', who: 'YOU', t: 'Merge the pull request', s: ['the policy and the workflow', 'reach the default branch'] },
    { n: 6, x: cols[0], y: r2, role: 'mute', who: 'ADMIN, OPTIONAL', t: 'Add a ruleset', s: ['that requires archfit/gate'] },
  ];

  const my = (s) => s.y + H / 2;
  const a12 = [[cols[0] + W, my(steps[0])], [cols[1], my(steps[0])]];
  const a23 = [[cols[1] + W, my(steps[0])], [cols[2], my(steps[0])]];
  const a34 = [[cols[2] + W / 2, r1 + H], [cols[2] + W / 2, r2]];
  const a45 = [[cols[2], my(steps[3])], [cols[1] + W, my(steps[3])]];
  const a56 = [[cols[1], my(steps[3])], [cols[0] + W, my(steps[3])]];
  f.add(f.arrow(a12), f.arrow(a23), f.arrow(a34), f.arrow(a45), f.arrow(a56, { dash: true }));

  for (const s of steps) {
    const cls = s.role === 'mute' ? 'card dash' : `s-${s.role}`;
    f.add(
      f.rect(s.x, s.y, W, H, cls),
      f.badge(s.x + 26, s.y + 28, s.n, s.role === 'mute' ? 'mute' : s.role),
      f.text(s.x + 46, s.y + 32, s.who, { cls: 'cap' }),
      f.text(s.x + 16, s.y + 62, s.t, { cls: `t1${s.mono ? ' m' : ''}`, maxW: W - 28 }),
      f.lines(s.x + 16, s.y + 82, s.s, { cls: 't3 mu', lh: 15, maxW: W - 28 }),
    );
  }

  // states
  const sy = 372;
  const state = (s, label, role, note) => [
    f.arrow([[s.x + 100, r2 + H], [s.x + 100, sy]], { role: role === 'ok' ? 'ok' : 'n' }),
    f.pill(s.x, sy, 200, 30, label, role, { glyph: 'check' }),
    f.text(s.x, sy + 52, note, { cls: 't3 mu' }),
  ];
  f.add(
    state(steps[4], 'advisory checks on', 'mute', 'A result is shown. Nothing blocks a merge.'),
    state(steps[5], 'required checks on', 'ok', 'A fail blocks a merge.'),
  );

  // motion
  const ring = (s, t) => f.show([[t - 0.1, t + 1.3]], f.rect(s.x - 4, s.y - 4, W + 8, H + 8, `ring-${s.role === 'mute' ? 'engine' : s.role}`, { r: 15 }));
  f.add(
    f.packet([
      leg(a12, 1.2, 2.0), leg(a23, 3.2, 4.0), leg(a34, 5.2, 6.0), leg(a45, 7.2, 8.0), leg(a56, 9.2, 10.0),
    ]),
    ring(steps[0], 0.3), ring(steps[1], 2.2), ring(steps[2], 4.2), ring(steps[3], 6.2), ring(steps[4], 8.2), ring(steps[5], 10.2),
  );
  return f;
}

// ------------------------------------------------------------------ 5 hooks

function hooks() {
  const f = new Fig({
    file: 'commands-hooks',
    title: 'The four hook events',
    desc: 'Four hook events call archfit hook run. At session start, session-start records HEAD as the session base and prints the agent lines. It never stops anything. After each edit, post-tool-use asks can about each import added since the base. A no goes back to the agent. When the agent stops, stop runs check. A fail stops the agent one time. On git commit, pre-commit runs check on the staged content. A fail stops the commit. An unknown is shown and stops nothing.',
    h: 476,
    loop: 16,
  });
  f.stage();

  const W = 214;
  const gap = 24;
  const xs = [0, 1, 2, 3].map((i) => 36 + i * (W + gap));
  const cols = [
    {
      cap: 'THE SESSION STARTS', ev: 'session-start', tags: ['Claude Code', 'Codex'],
      runs: 'Records HEAD as the session base. Prints the five agent lines.',
      res: [['mute', 'always', 'never stops']],
    },
    {
      cap: 'AFTER EACH EDIT', ev: 'post-tool-use', tags: ['Claude Code', 'Codex'],
      runs: 'Asks can about each import that a line added since the base.',
      res: [['ok', 'yes', 'silent'], ['warn', 'unknown', 'silent'], ['bad', 'no', 'back to the agent, with the file, the line, and the record']],
    },
    {
      cap: 'THE AGENT STOPS', ev: 'stop', tags: ['Claude Code', 'Codex'],
      runs: 'Runs check, as you would before you finish.',
      res: [['ok', 'pass', 'silent'], ['bad', 'fail', 'stops the agent one time'], ['warn', 'unknown', 'shows the record only']],
    },
    {
      cap: 'GIT COMMIT', ev: 'pre-commit', tags: ['git'],
      runs: 'Runs check on the staged content, against HEAD.',
      res: [['ok', 'pass', 'silent'], ['bad', 'fail', 'the commit stops'], ['warn', 'unknown', 'shows the record only']],
    },
  ];

  const ay = 72;
  const cy0 = 98;
  const CH = 314;
  f.add(f.arrow([[xs[0] + W / 2, ay], [xs[3] + W / 2, ay]], { head: true }));
  const axis = xs.map((x) => [x + W / 2, ay]);

  cols.forEach((c, i) => {
    const x = xs[i];
    const body = [
      f.rect(x, cy0, W, CH, 'card'),
      f.text(x + 16, cy0 + 30, c.ev, { cls: 't1 m', maxW: W - 28 }),
    ];
    let tx = x + 16;
    for (const t of c.tags) {
      const ch = f.chip(tx, cy0 + 44, t, { role: 'n' });
      body.push(ch.svg);
      tx += ch.w + 6;
    }
    body.push(f.text(x + 16, cy0 + 96, 'RUNS', { cls: 'cap' }));
    body.push(f.lines(x + 16, cy0 + 114, wrap(c.runs, W - 32, 't2'), { cls: 't2', lh: 17 }));
    body.push(f.text(x + 16, cy0 + 176, 'RESULT', { cls: 'cap' }));
    let y = cy0 + 190;
    for (const [role, k, txt] of c.res) {
      const ch = f.chip(x + 16, y, k, { role, mono: true });
      const lines = wrap(txt, W - 32 - ch.w - 8, 't3');
      body.push(ch.svg, f.lines(x + 16 + ch.w + 8, y + 16.4, lines, { cls: 't3 mu', lh: 14 }));
      y += Math.max(32, 14 * lines.length + 12);
    }
    f.add(
      f.text(x + W / 2, 44, c.cap, { cls: 'cap', anchor: 'middle' }),
      `<path d="M${x + W / 2} ${ay + 11}V${cy0}" class="hair"/>`,
      f.badge(x + W / 2, ay, i + 1),
      f.focus([[i * 4, i * 4 + 4]], body.join(''), { lo: 0.5 }),
    );
  });

  f.add(
    f.packet(axis.slice(1).map((p, i) => leg([axis[i], p], i * 4 + 3.2, i * 4 + 4.4)), { role: 'engine' }),
    f.rich(36, 446, [['', 'The hooks read changes with git, so an edit made in a shell counts. To install or repair them: '], ['m b', 'archfit doctor --fix'], ['', '.']], { cls: 't3 mu', maxW: 928 }),
  );
  return f;
}

export default [map, checkBase, request, setup, hooks];
