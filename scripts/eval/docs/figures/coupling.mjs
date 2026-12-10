// The figures of docs/coupling.md: the quadrants, the surface, and the balance
// table of the Balanced Coupling model. Values come from internal/relationship/scoring/scorer_book.go
// (ordinals, formula, bands) and internal/relationship/balance (strength from
// the surface, the volatility of the target).

import { Fig, esc } from './kit.mjs';

const big = (x, y, s, cls, size = 26) =>
  `<text x="${x}" y="${y}" class="${cls}" text-anchor="middle" style="font-size:${size}px;font-weight:700">${esc(s)}</text>`;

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

export default [quadrants, surface, matrix];
