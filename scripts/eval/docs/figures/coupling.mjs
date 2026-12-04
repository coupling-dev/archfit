// The figures of docs/coupling.md: the Balanced Coupling model and how Archfit
// applies it. Values come from internal/relationship/scoring/scorer_book.go
// (ordinals, formula, bands) and internal/relationship/balance (strength from
// the surface, the volatility of the target).

import { Fig, esc } from './kit.mjs';

const big = (x, y, s, cls, size = 26) =>
  `<text x="${x}" y="${y}" class="${cls}" text-anchor="middle" style="font-size:${size}px;font-weight:700">${esc(s)}</text>`;

const letter = (f, cx, cy, s, role = 'engine', r = 13) =>
  `<g><circle cx="${cx}" cy="${cy}" r="${r}" class="f-${role}"/><text x="${cx}" y="${cy + 4.6}" class="t2 b wh" text-anchor="middle">${s}</text></g>`;

// ------------------------------------------------------------ 1 dimensions

function dimensions() {
  const f = new Fig({
    file: 'coupling-dimensions',
    title: 'One dependency, three questions',
    desc: 'The orders module depends on the billing module, so knowledge flows from billing to orders. Strength asks how much knowledge crosses. Distance asks how far it travels. Volatility asks how often billing changes. The balance combines the three on a scale of 1 to 10.',
    h: 444,
    loop: 8,
  });
  f.stage();

  const A = { x: 60, y: 70, w: 230, h: 84 };
  const B = { x: 710, y: 70, w: 230, h: 84 };
  const yDep = A.y + 28;
  const yKn = A.y + 58;

  f.add(
    f.text(A.x, 46, 'DOWNSTREAM', { cls: 'cap' }),
    f.text(B.x, 46, 'UPSTREAM', { cls: 'cap' }),
    f.rect(A.x, A.y, A.w, A.h, 'card'),
    f.text(A.x + 20, A.y + 36, 'orders', { cls: 't1 m' }),
    f.text(A.x + 20, A.y + 58, 'uses billing', { cls: 't3 mu' }),
    f.rect(B.x, B.y, B.w, B.h, 's-engine'),
    f.text(B.x + 20, B.y + 36, 'billing', { cls: 't1 m' }),
    f.text(B.x + 20, B.y + 58, 'shares what it knows', { cls: 't3 mu' }),
    f.arrow([[A.x + A.w, yDep], [B.x - 2, yDep]], { role: 'n' }),
    f.text(500, yDep - 10, 'orders depends on billing', { cls: 't3 mu', anchor: 'middle' }),
    f.arrow([[B.x, yKn], [A.x + A.w + 2, yKn]], { role: 'app', dash: true }),
    letter(f, 500, yKn, 'S', 'app'),
    f.text(500, yKn + 30, 'knowledge flows the other way', { cls: 't3 k-app', anchor: 'middle' }),
    // distance bracket
    `<path d="M${A.x + A.w} 186V196H${B.x}V186" class="l-n"/>`,
    letter(f, 500, 196, 'D'),
    letter(f, B.x + B.w - 4, B.y + 4, 'V', 'warn'),
  );

  const cards = [
    { k: 'S', role: 'app', t: 'Strength', q: ['How much knowledge', 'crosses the boundary?'], ch: 'Book chapter 7' },
    { k: 'D', role: 'engine', t: 'Distance', q: ['How far does the', 'knowledge travel?'], ch: 'Book chapter 8' },
    { k: 'V', role: 'warn', t: 'Volatility', q: ['How often does the', 'upstream change?'], ch: 'Book chapter 9' },
  ];
  const y = 240;
  cards.forEach((c, i) => {
    const x = 40 + i * 222;
    f.add(
      f.rect(x, y, 200, 130, 'card'),
      letter(f, x + 28, y + 30, c.k, c.role),
      f.text(x + 50, y + 35, c.t, { cls: 't1', maxW: 140 }),
      f.lines(x + 20, y + 68, c.q, { cls: 't2', maxW: 170 }),
      f.text(x + 20, y + 114, c.ch, { cls: 't3 mu', maxW: 170 }),
    );
  });
  // the three dimensions join into the balance
  const by = y + 146;
  f.add(
    `<path d="M140 ${y + 130}V${by}M362 ${y + 130}V${by}M584 ${y + 130}V${by}M140 ${by}H850" class="l-engine"/>`,
    f.arrow([[850, by], [850, y + 132]], { role: 'engine' }),
    f.rect(740, y, 220, 130, 'f-engine'),
    f.text(760, y + 35, 'Balance', { cls: 't1 wh' }),
    f.text(760, y + 68, 'max(|S − D|, 10 − V) + 1', { cls: 't3 m wh', maxW: 190 }),
    f.text(760, y + 90, '1 to 10, higher is better', { cls: 't3 wh', maxW: 190 }),
    f.text(760, y + 114, 'Book chapter 10', { cls: 't3 wh', maxW: 190 }),
    f.text(40, 424, 'The upstream module shares the knowledge, so the volatility of the upstream module decides.', { cls: 't2 mu' }),
  );

  f.add(
    f.packet([{ pts: [[A.x + A.w, yDep], [B.x, yDep]], t0: 0.4, t1: 2.4 }], { role: 'n', size: 4.6 }),
    f.packet([{ pts: [[B.x, yKn], [A.x + A.w, yKn]], t0: 3.0, t1: 5.4 }], { role: 'app', size: 4.6 }),
  );
  return f;
}

// --------------------------------------------------------------- 2 scales

function scales() {
  const f = new Fig({
    file: 'coupling-scales',
    title: 'How Archfit reads the scales of the book',
    desc: 'Three scales from 1 to 10. Strength: Archfit scores contract 1 from public, model 3 from model, and intrusive 10 from any other path. It finds copies (symmetric 9) without a score and does not measure functional 8. Distance: Archfit uses 9 for every module boundary and gives no score inside one module (2); it does not use 1, 3 to 7, 8 or 10. Volatility: Archfit reads low 3, medium 6 and high 10 from the policy; undeclared counts as 10; it does not use legacy 1.',
    h: 520,
  });
  f.stage();

  const X = (v) => 260 + (v - 1) * 74;
  const rows = [
    {
      name: 'Strength', ch: 'Book chapter 7', src: 'Archfit: the surface', y: 120,
      marks: [
        { v: 1, use: 'yes', up: 'public', mono: true, down: ['contract'] },
        { v: 3, use: 'yes', up: 'model', mono: true, down: ['model'] },
        { v: 8, use: 'no', down: ['functional'] },
        { v: 9, use: 'abstain', up: 'a copy', down: ['symmetric'] },
        { v: 10, use: 'yes', up: 'other paths', down: ['intrusive'] },
      ],
    },
    {
      name: 'Distance', ch: 'Book chapter 8', src: 'Archfit: the boundary', y: 262,
      range: [3, 7, 'other packages'],
      marks: [
        { v: 1, use: 'no', down: ['one object'] },
        { v: 2, use: 'abstain', up: 'one module', down: ['one package'] },
        { v: 8, use: 'no', down: ['libraries'] },
        { v: 9, use: 'yes', up: 'module boundary', down: ['services'] },
        { v: 10, use: 'no', down: ['vendors'] },
      ],
    },
    {
      name: 'Volatility', ch: 'Book chapter 9', src: 'Archfit: the policy', y: 404,
      marks: [
        { v: 1, use: 'no', down: ['legacy'] },
        { v: 3, use: 'yes', up: 'low', mono: true, down: ['supporting,', 'generic'] },
        { v: 6, use: 'yes', up: 'medium', mono: true, down: ['not in the book'] },
        { v: 10, use: 'yes', up: 'high', mono: true, down: ['core'] },
      ],
    },
  ];

  f.add(f.text(40, 38, 'THE BOOK SCALE FROM 1 TO 10, AND THE VALUES ARCHFIT USES', { cls: 'cap' }));

  for (const r of rows) {
    const y = r.y;
    f.add(
      f.rect(24, y - 64, 952, 128, 'card'),
      f.text(44, y - 14, r.name, { cls: 't1' }),
      f.text(44, y + 8, r.ch, { cls: 't3 mu' }),
      f.text(44, y + 28, r.src, { cls: 't3 k-engine b', maxW: 170 }),
      `<path d="M${X(1) - 14} ${y}H${X(10) + 14}" class="hair" style="stroke-width:2"/>`,
    );
    for (let v = 1; v <= 10; v++) f.add(`<circle cx="${X(v)}" cy="${y}" r="2.5" class="f-n" opacity=".5"/>`);
    if (r.range) {
      const [a, b, label] = r.range;
      f.add(
        f.rect(X(a) - 11, y - 11, X(b) - X(a) + 22, 22, 'well', { r: 11 }),
        f.text((X(a) + X(b)) / 2, y + 4.4, '3 to 7', { cls: 't3 mu', anchor: 'middle' }),
        f.text((X(a) + X(b)) / 2, y + 32, label, { cls: 't3 mu', anchor: 'middle' }),
      );
    }
    for (const m of r.marks) {
      const x = X(m.v);
      if (m.use === 'yes') {
        f.add(`<circle cx="${x}" cy="${y}" r="13" class="f-engine"/>`, f.text(x, y + 4.4, String(m.v), { cls: 't3 b wh', anchor: 'middle' }));
      } else if (m.use === 'abstain') {
        f.add(`<circle cx="${x}" cy="${y}" r="13" class="card" style="stroke:var(--engine-solid);stroke-width:2;stroke-dasharray:3 3"/>`, f.text(x, y + 4.4, String(m.v), { cls: 't3 b k-engine', anchor: 'middle' }));
      } else {
        f.add(`<circle cx="${x}" cy="${y}" r="13" class="card" style="stroke:var(--strong);stroke-width:1.5"/>`, f.text(x, y + 4.4, String(m.v), { cls: 't3 mu', anchor: 'middle' }));
      }
      if (m.up) f.add(f.text(x, y - 24, m.up, { cls: `t3 b k-engine${m.mono ? ' m' : ''}`, anchor: 'middle', maxW: m.v === 9 && r.name === 'Distance' ? 140 : 72 }));
      f.add(f.lines(x, y + 32, m.down, { cls: 't3 mu', anchor: 'middle', lh: 15, maxW: m.v === 6 ? 120 : 72 }));
    }
  }

  const ly = 498;
  f.add(
    `<circle cx="50" cy="${ly - 4}" r="8" class="f-engine"/>`,
    f.text(66, ly, 'Archfit uses this value', { cls: 't3 mu' }),
    `<circle cx="260" cy="${ly - 4}" r="8" class="card" style="stroke:var(--engine-solid);stroke-width:2;stroke-dasharray:3 3"/>`,
    f.text(276, ly, 'Archfit sees it, gives no score', { cls: 't3 mu' }),
    `<circle cx="490" cy="${ly - 4}" r="8" class="card" style="stroke:var(--strong);stroke-width:1.5"/>`,
    f.text(506, ly, 'Book value that Archfit does not use', { cls: 't3 mu' }),
    f.text(976 - 20, ly, 'Undeclared volatility counts as 10.', { cls: 't3 mu', anchor: 'end' }),
  );
  return f;
}

// ------------------------------------------------------------ 3 quadrants

function quadrants() {
  const f = new Fig({
    file: 'coupling-quadrants',
    title: 'Strength against distance, and the volatility that balances them',
    desc: 'A two by two grid. High strength at low distance is high cohesion. High strength at high distance is global complexity. Low strength at low distance is local complexity. Low strength at high distance is loose coupling. Every dependency between two modules is in the high distance column: the public part is loose coupling, a use past the surface is global complexity. A complex cell is still balanced when the upstream module has low volatility.',
    h: 470,
  });
  f.stage();

  const G = { x: 170, y: 76, w: 250, h: 150, gap: 10 };
  const cx = (c) => G.x + c * (G.w + G.gap);
  const cy = (r) => G.y + r * (G.h + G.gap);

  f.add(
    f.text(cx(0) + G.w / 2, 56, 'LOW DISTANCE · CLOSE', { cls: 'cap', anchor: 'middle' }),
    f.text(cx(1) + G.w / 2, 56, 'HIGH DISTANCE · FAR', { cls: 'cap', anchor: 'middle' }),
    f.text(40, cy(0) + 68, 'High strength', { cls: 't2 b', maxW: 120 }),
    f.text(40, cy(0) + 88, 'much knowledge', { cls: 't3 mu', maxW: 120 }),
    f.text(40, cy(1) + 68, 'Low strength', { cls: 't2 b', maxW: 120 }),
    f.text(40, cy(1) + 88, 'little knowledge', { cls: 't3 mu', maxW: 120 }),
  );

  const cells = [
    { c: 0, r: 0, role: 'ok', t: 'High cohesion', l: ['Parts that change together', 'are kept together.'] },
    { c: 1, r: 0, role: 'bad', t: 'Global complexity', l: ['A change cascades', 'across a long distance.'] },
    { c: 0, r: 1, role: 'warn', t: 'Local complexity', l: ['Unrelated parts', 'are kept together.'] },
    { c: 1, r: 1, role: 'ok', t: 'Loose coupling', l: ['Little knowledge', 'travels far.'] },
  ];
  for (const k of cells) {
    const x = cx(k.c);
    const y = cy(k.r);
    f.add(
      f.rect(x, y, G.w, G.h, `s-${k.role}`),
      f.text(x + 18, y + 32, k.t, { cls: `t1 k-${k.role}`, maxW: G.w - 36 }),
      f.lines(x + 18, y + 56, k.l, { cls: 't2', maxW: G.w - 36 }),
    );
  }
  // where Archfit puts a use
  const c1 = f.chip(cx(1) + 18, cy(0) + 108, 'past the surface · intrusive', { role: 'bad', cls: 'b' });
  const c2 = f.chip(cx(1) + 18, cy(1) + 108, 'public part · contract', { role: 'ok', cls: 'b' });
  f.add(c1.svg, c2.svg);
  f.add(
    f.text(cx(0) + G.w / 2, cy(1) + G.h + 30, 'Inside one module: Archfit abstains', { cls: 't3 mu', anchor: 'middle' }),
    f.text(cx(1) + G.w / 2, cy(1) + G.h + 30, 'Between two modules: D = 9, always', { cls: 't3 b k-engine', anchor: 'middle' }),
  );

  // volatility panel
  const P = { x: 710, y: 76, w: 250, h: 310 };
  f.add(
    f.rect(P.x, P.y, P.w, P.h, 's-warn'),
    f.text(P.x + 18, P.y + 32, 'Low volatility balances it', { cls: 't1 k-warn', maxW: P.w - 30 }),
    f.lines(P.x + 18, P.y + 58, ['A complex cell is still balanced', 'when the upstream module', 'seldom changes: the cascade', 'seldom comes.'], { cls: 't2', maxW: P.w - 30 }),
    f.rect(P.x + 14, P.y + 138, P.w - 28, 70, 'card', { r: 8 }),
    f.lines(P.x + 26, P.y + 160, ['BALANCE =', '  (STRENGTH XOR DISTANCE)', '  OR NOT VOLATILITY'], { cls: 't3 m', lh: 18, maxW: P.w - 50 }),
    f.text(P.x + 18, P.y + 236, 'Past the surface into:', { cls: 't3 mu' }),
  );
  const e1 = f.chip(P.x + 18, P.y + 248, 'a high module: 2/10', { role: 'bad', cls: 'b' });
  const e2 = f.chip(P.x + 18, P.y + 278, 'a low module: 8/10', { role: 'ok', cls: 'b' });
  f.add(e1.svg, e2.svg);
  f.add(f.text(40, 452, 'Book chapter 10. Opposite levels of strength and distance give modularity; equal levels give complexity.', { cls: 't3 mu' }));
  return f;
}

// --------------------------------------------------------------- 4 surface

function surface() {
  const f = new Fig({
    file: 'coupling-surface',
    title: 'Archfit reads strength from the surface of the target',
    desc: 'The orders module uses three paths of the billing module, which has high volatility. billing/api is in public: contract, strength 1, balance 9, passes. billing/domain is in model: model, strength 3, balance 7, passes. billing/ledger is in neither: intrusive, strength 10, balance 2, fails the default minimum of 7.',
    h: 470,
    loop: 10,
  });
  f.stage();

  const O = { x: 40, y: 104, w: 190, h: 242 };
  const C = { x: 390, y: 60, w: 410, h: 302 };
  const zones = [
    { path: 'billing/api', sub: 'declared in public', cls: 's-ok', s: 'contract · 1', role: 'ok', bal: '9/10', pass: true },
    { path: 'billing/domain', sub: 'declared in model', cls: 's-engine', s: 'model · 3', role: 'engine', bal: '7/10', pass: true },
    { path: 'billing/ledger', sub: 'in neither: past the surface', cls: 'card dash', s: 'intrusive · 10', role: 'bad', bal: '2/10', pass: false },
  ];
  const zy = (i) => 104 + i * 86;
  const mid = (i) => zy(i) + 35;

  f.add(
    f.text(O.x, 40, 'THE USE', { cls: 'cap' }),
    f.text(O.x + O.w + 24, 40, 'STRENGTH', { cls: 'cap' }),
    f.text(C.x + 20, 40, 'WHERE IT LANDS', { cls: 'cap' }),
    f.text(830, 40, 'BALANCE · MIN 7', { cls: 'cap' }),
    f.rect(O.x, O.y, O.w, O.h, 'card'),
    f.text(O.x + 20, O.y + O.h / 2 - 4, 'orders', { cls: 't1 m' }),
    f.text(O.x + 20, O.y + O.h / 2 + 18, 'imports billing', { cls: 't3 mu' }),
    f.rect(C.x, C.y, C.w, C.h, 'well'),
    f.rich(C.x + 20, C.y + 28, [['m b', 'billing'], ['mu', '   volatility: high']], { cls: 't2' }),
  );
  zones.forEach((z, i) => {
    const y = zy(i);
    f.add(
      f.rect(C.x + 20, y, C.w - 40, 70, z.cls, z.cls === 'card dash' ? { attrs: ' style="stroke:var(--strong)"' } : {}),
      f.text(C.x + 40, y + 31, z.path, { cls: 't2 b m' }),
      f.text(C.x + 40, y + 51, z.sub, { cls: 't3 mu', maxW: C.w - 80 }),
      f.arrow([[O.x + O.w, mid(i)], [C.x + 18, mid(i)]], { role: z.role }),
    );
    const chip = f.chip((O.x + O.w + C.x + 20) / 2, mid(i) - 12, z.s, { role: z.role, cls: 'b', center: true });
    f.add(chip.svg);
    f.add(f.pill(830, mid(i) - 14, 120, 28, `${z.bal} ${z.pass ? 'pass' : 'fail'}`, z.pass ? 'ok' : 'bad', { glyph: z.pass ? 'check' : 'cross' }));
  });

  // the two strengths an import cannot show
  const ny = 384;
  f.add(
    f.rect(40, ny, 450, 62, 'card'),
    f.rich(58, ny + 26, [['b', 'A copy'], ['', ' of a literal in two modules: '], ['m b', 'symmetric'], ['', ' · 9']], { cls: 't3', maxW: 420 }),
    f.text(58, ny + 46, 'The duplication rule finds it. It gives no balance.', { cls: 't3 mu', maxW: 420 }),
    f.rect(510, ny, 450, 62, 'card'),
    f.rich(528, ny + 26, [['b', 'Shared business rules'], ['', ' with no import: '], ['m b', 'functional'], ['', ' · 8']], { cls: 't3', maxW: 420 }),
    f.text(528, ny + 46, 'No import shows it. Archfit does not measure it.', { cls: 't3 mu', maxW: 420 }),
  );

  f.add(
    f.packet(zones.map((z, i) => ({ pts: [[O.x + O.w, mid(i)], [C.x + 18, mid(i)]], t0: 0.4 + i * 3, t1: 2.2 + i * 3 })), { role: 'engine', size: 4.6 }),
  );
  return f;
}

// --------------------------------------------------------------- 5 balance

function matrix() {
  const f = new Fig({
    file: 'coupling-balance',
    title: 'The balance of a use between two modules',
    desc: 'Rows are the volatility of the target: low 3, medium 6, high 10. Columns are the use: public part (contract 1), model part (model 3), past the surface (intrusive 10). Low: 9, 8, 8. Medium: 9, 7, 5. High: 9, 7, 2. The default min_balance is 7, so a use past the surface fails into a medium or high module.',
    h: 470,
  });
  f.stage();

  const cols = [
    { t: 'Public part', s: 'contract · S = 1' },
    { t: 'Model part', s: 'model · S = 3' },
    { t: 'Past the surface', s: 'intrusive · S = 10' },
  ];
  const rows = [
    { t: 'low', s: 'V = 3', vals: [9, 8, 8] },
    { t: 'medium', s: 'V = 6', vals: [9, 7, 5] },
    { t: 'high', s: 'V = 10', vals: [9, 7, 2] },
  ];
  const band = (b) => (b >= 9 ? ['none', 'f-ok', 'wh'] : b >= 7 ? ['low', 's-ok', 'k-ok'] : b >= 5 ? ['medium', 's-warn', 'k-warn'] : b >= 3 ? ['high', 's-bad', 'k-bad'] : ['critical', 'f-bad', 'wh']);
  const X0 = 230;
  const CW = 233;
  const GAP = 10;
  const cx = (c) => X0 + c * (CW + GAP);
  const Y0 = 100;
  const RH = 74;
  const ry = (r) => Y0 + r * (RH + GAP);

  f.add(f.text(40, 44, 'TARGET', { cls: 'cap' }), f.text(40, 62, 'VOLATILITY', { cls: 'cap' }));
  cols.forEach((c, i) => {
    f.add(
      f.text(cx(i) + CW / 2, 50, c.t, { cls: 't2 b', anchor: 'middle', maxW: CW }),
      f.text(cx(i) + CW / 2, 70, c.s, { cls: 't3 mu m', anchor: 'middle', maxW: CW }),
    );
  });
  rows.forEach((r, j) => {
    const y = ry(j);
    f.add(f.text(40, y + 34, r.t, { cls: 't1 m' }), f.text(40, y + 54, r.s, { cls: 't3 mu' }));
    r.vals.forEach((v, i) => {
      const [name, shape, ink] = band(v);
      const x = cx(i);
      f.add(
        f.rect(x, y, CW, RH, shape, { r: 10 }),
        big(x + CW / 2, y + 40, String(v), ink),
        f.text(x + CW / 2, y + 60, name, { cls: `t3 ${ink}`, anchor: 'middle' }),
      );
      if (v < 7) {
        const role = ink === 'wh' ? null : 'bad';
        f.add(role ? f.icon('cross', x + CW - 30, y + 8, 20, 'bad') : `<g><circle cx="${x + CW - 20}" cy="${y + 18}" r="10" fill="none" stroke="#fff" stroke-width="1.6"/>${f.glyph('cross', x + CW - 20, y + 18, 12)}</g>`);
      }
    });
  });

  const fy = ry(3) + 8;
  f.add(
    f.rect(X0, fy, 3 * CW + 2 * GAP, 44, 'card', { r: 10 }),
    f.text(X0 + 18, fy + 27, 'balance = max(|S − 9|, 10 − V) + 1', { cls: 't3 m b' }),
    f.text(X0 + 3 * CW + 2 * GAP - 18, fy + 27, 'D = 9 for every use between two modules', { cls: 't3 mu', anchor: 'end' }),
  );
  const ly = fy + 82;
  let x = 40;
  f.add(f.text(x, ly + 16, 'BANDS', { cls: 'cap' }));
  x += 64;
  for (const [label, shape, ink] of [['9–10 none', 'f-ok', 'wh'], ['7–8 low', 's-ok', 'k-ok'], ['5–6 medium', 's-warn', 'k-warn'], ['3–4 high', 's-bad', 'k-bad'], ['1–2 critical', 'f-bad', 'wh']]) {
    const w = label.length * 7.6 + 24;
    f.add(f.rect(x, ly, w, 24, shape, { r: 12 }), f.text(x + w / 2, ly + 16.2, label, { cls: `t3 b ${ink}`, anchor: 'middle' }));
    x += w + 10;
  }
  f.add(
    f.icon('cross', x + 14, ly + 2, 20, 'bad'),
    f.text(x + 40, ly + 16, 'below min_balance 7: a new use fails', { cls: 't3 mu', maxW: 960 - x - 40 }),
  );
  return f;
}

// ------------------------------------------------------------ 6 automation

function automation() {
  const f = new Fig({
    file: 'coupling-automation',
    title: 'How Archfit applies the model',
    desc: 'Archfit reads the policy, the imports and the literals of a change. It scores each dependency between two modules: strength from the surface of the target, distance 9, and the volatility of the target, then the balance. archfit can answers before an import. archfit check fails a new use below min_balance. archfit request asks an owner to change the surface. archfit report measures the whole tree and never decides a change.',
    h: 470,
    loop: 10,
  });
  f.stage();

  f.add(
    f.text(40, 40, 'INPUTS', { cls: 'cap' }),
    f.text(320, 40, 'SCORE EACH USE BETWEEN MODULES', { cls: 'cap' }),
    f.text(690, 40, 'WHAT ARCHFIT DOES WITH IT', { cls: 'cap' }),
  );

  // inputs
  const inputs = [
    { y: 60, h: 112, icon: 'doc', t: '.archfit.yaml', mono: true, l: ['modules, depends_on', 'public and model globs', 'volatility or subdomain'] },
    { y: 188, h: 92, icon: 'repo', t: 'Imports', l: ['from each language', 'extractor, both trees'] },
    { y: 296, h: 92, icon: 'diff', t: 'Literals', l: ['identical values in', 'two modules'] },
  ];
  for (const i of inputs) {
    f.add(
      f.rect(40, i.y, 236, i.h, 'card'),
      f.rect(54, i.y + 14, 34, 34, 'well', { r: 9 }),
      f.icon(i.icon, 61, i.y + 21, 20, 'n'),
      f.text(100, i.y + 36, i.t, { cls: `t2 b${i.mono ? ' m' : ''}` }),
      f.lines(100, i.y + 60, i.l, { cls: 't3 mu', lh: 16, maxW: 168 }),
      `<path d="M276 ${i.y + i.h / 2}H298" class="l-n"/>`,
    );
  }
  // the three inputs join one bus into the score
  f.add(`<path d="M298 ${inputs[0].y + inputs[0].h / 2}V${inputs[2].y + inputs[2].h / 2}" class="l-n"/>`, f.arrow([[298, 174], [318, 174]], { role: 'n' }));

  // score
  const S = { x: 320, y: 60, w: 330, h: 228 };
  f.add(f.rect(S.x, S.y, S.w, S.h, 's-engine'));
  const dims = [
    { k: 'S', role: 'app', t: 'strength', l: 'where the used path sits in', l2: 'the surface of the target' },
    { k: 'D', role: 'engine', t: 'distance', l: '9 at every module boundary', l2: '' },
    { k: 'V', role: 'warn', t: 'volatility', l: 'the declared volatility', l2: 'of the target' },
  ];
  dims.forEach((d, i) => {
    const y = S.y + 22 + i * 68;
    f.add(
      letter(f, S.x + 32, y + 18, d.k, d.role),
      f.text(S.x + 56, y + 16, d.t, { cls: 't2 b' }),
      f.text(S.x + 56, y + 34, d.l, { cls: 't3 mu', maxW: S.w - 70 }),
      d.l2 && f.text(S.x + 56, y + 50, d.l2, { cls: 't3 mu', maxW: S.w - 70 }),
    );
  });
  f.add(
    f.arrow([[S.x + S.w / 2, S.y + S.h], [S.x + S.w / 2, 314]], { role: 'engine' }),
    f.rect(S.x, 316, S.w, 72, 'f-engine'),
    f.text(S.x + 20, 344, 'Balance, 1 to 10', { cls: 't2 b wh' }),
    f.text(S.x + 20, 368, 'max(|S − D|, 10 − V) + 1', { cls: 't3 m wh' }),
  );

  // actions
  const A = { x: 700, w: 260, h: 74 };
  const acts = [
    { y: 60, cmd: 'archfit can', l: ['Before an import: yes, or the', 'balance and the surface.'] },
    { y: 152, cmd: 'archfit check', l: ['On a change: a new use below', 'min_balance is an error.'] },
    { y: 244, cmd: 'archfit request', l: ['Asks an owner to add the', 'package to the surface.'], role: 'app' },
    { y: 336, cmd: 'archfit report', l: ['Measures the whole tree.', 'It never decides a change.'] },
  ];
  const bus = 676;
  f.add(`<path d="M${S.x + S.w} 352H${bus}V${acts[3].y + 37}" class="l-engine"/>`, `<path d="M${bus} 352V${acts[0].y + 37}" class="l-engine"/>`);
  for (const a of acts) {
    const linked = a.cmd !== 'archfit request';
    f.add(
      f.rect(A.x, a.y, A.w, A.h, a.role === 'app' ? 's-app' : 'card'),
      f.text(A.x + 16, a.y + 26, a.cmd, { cls: 't2 b m' }),
      f.lines(A.x + 16, a.y + 46, a.l, { cls: 't3 mu', lh: 16, maxW: A.w - 28 }),
      linked && f.arrow([[bus, a.y + 37], [A.x - 2, a.y + 37]], { role: 'engine' }),
    );
  }
  f.add(
    f.arrow([[A.x + A.w - 30, acts[1].y + A.h], [A.x + A.w - 30, acts[2].y - 2]], { role: 'app' }),
    f.text(A.x + A.w - 40, acts[1].y + A.h + 13, 'past the surface', { cls: 't3 k-app', anchor: 'end' }),
  );
  f.add(f.text(40, 452, 'can, check and request act on one change. The report describes the tree; its measurements never gate.', { cls: 't3 mu' }));

  f.add(
    f.packet([
      { pts: [[276, 116], [298, 116], [298, 174], [318, 174]], t0: 0.3, t1: 1.0 },
      { pts: [[S.x + S.w / 2, S.y + S.h], [S.x + S.w / 2, 316]], t0: 1.4, t1: 2.0 },
      { pts: [[S.x + S.w, 352], [bus, 352], [bus, acts[1].y + 37], [A.x, acts[1].y + 37]], t0: 2.4, t1: 4.2 },
    ], { role: 'engine', size: 4.6 }),
  );
  return f;
}

export default [dimensions, scales, quadrants, surface, matrix, automation];
