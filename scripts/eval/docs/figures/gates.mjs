// The eight gates of `archfit check`. The order and the next steps are the
// order and the texts of internal/application/changecheck and
// internal/assessment/count.

import { Fig } from './kit.mjs';

const GATES = [
  { cond: 'No target branch, or no merge base', exit: 'unknown', next: [['', 'pass '], ['m', '--base'], ['', ', or '], ['m', 'git fetch --unshallow']] },
  { cond: 'The local policy differs from the target policy', exit: 'unknown', next: [['', 'restore the policy, or merge the target']] },
  { cond: 'The policy is missing or not valid', exit: 'unknown', next: [['m', 'archfit init'], ['', ', or fix the policy']] },
  { cond: 'The policy does not fit the files of the tree', exit: 'unknown', next: [['', 'fix the policy, or ask an owner']] },
  { cond: 'The base cannot be read', exit: 'unknown', next: [['m', 'git fetch'], ['', ', then check again']] },
  { cond: 'The change adds an error, or an exception expired', exit: 'fail', next: [['', 'fix the code, or '], ['m', 'archfit request']] },
  { cond: 'An unknown item counts', exit: 'unknown', next: [['', 'the step for its cause']] },
  { cond: 'None of the above', exit: 'pass', next: [['m', 'archfit: pass']] },
];

const EXIT = {
  unknown: { role: 'warn', glyph: 'question' },
  fail: { role: 'bad', glyph: 'cross' },
  pass: { role: 'ok', glyph: 'check' },
};

export default function gates() {
  const f = new Fig({
    file: 'architecture-gates',
    title: 'The eight gates of archfit check',
    desc: 'The check tests eight gates from top to bottom and stops at the first match. Gates 1 to 4 belong to changecheck, and each gives unknown: no target branch or merge base, a local policy that differs from the target policy, a policy that is missing or not valid, and a policy that does not fit the tree. Gates 5 to 8 belong to count.Assess. Gate 5, a base that cannot be read, gives unknown. Gate 6, an added error or an expired exception, gives fail. Gate 7, an unknown item that counts, gives unknown. Gate 8 gives pass. Every unknown and fail gives a next step.',
    h: 548,
    loop: 15,
  });
  f.stage();

  const X = { rail: 48, card: 76, cardW: 888, cond: 100, pill: 548, next: 688 };
  const top = (i) => (i < 4 ? 98 + 46 * i : 322 + 46 * (i - 4));
  const mid = (i) => top(i) + 20;

  f.add(
    f.text(X.cond, 42, 'IF THIS HOLDS', { cls: 'cap' }),
    f.text(X.pill, 42, 'STATUS', { cls: 'cap' }),
    f.text(X.next, 42, 'THE RECORD SAYS NEXT', { cls: 'cap' }),
    f.text(X.rail - 20, 42, 'GATE', { cls: 'cap' }),
  );

  // group strips: who decides
  const strip = (y, name, what, layer) => {
    const chip = f.chip(0, 0, layer, { cls: 'b' });
    return [
      f.rect(X.card, y, X.cardW, 26, 'well', { r: 8 }),
      f.rich(X.card + 14, y + 17.5, [['m b', name], ['mu', `  ${what}`]], { cls: 't3' }),
      f.rect(X.card + X.cardW - chip.w - 10, y + 3, chip.w, 20, layer === 'core' ? 'y4' : 'y3', { r: 10 }),
      f.text(X.card + X.cardW - 10 - chip.w / 2, y + 17, layer, { cls: 't3 b', anchor: 'middle' }),
    ].join('');
  };
  f.add(strip(58, 'changecheck', 'reads git and the policy · gates 1 to 4', 'application'));
  f.add(strip(282, 'count.Assess', 'compares the facts of the two trees · gates 5 to 8', 'core'));

  // rail
  f.add(`<path d="M${X.rail} ${mid(0)}V${mid(7)}" class="hair" style="stroke-width:2.5"/>`);

  // rows, highlights, text
  const hl = [];
  const rows = [];
  GATES.forEach((g, i) => {
    const e = EXIT[g.exit];
    const y = top(i);
    rows.push(f.rect(X.card, y, X.cardW, 40, 'card', { r: 10 }));
    hl.push({ i, role: e.role, y });
  });
  f.add(rows);

  // scenes: [gate, start, arrive, end, caption]
  const scenes = [
    { gate: 7, t0: 0.4, t1: 3.3, end: 5.0, cap: 'A change adds no error: the check tests all eight gates.' },
    { gate: 5, t0: 5.4, t1: 7.6, end: 10.0, cap: 'A change adds an error: gate 6 stops the check with fail.' },
    { gate: 1, t0: 10.4, t1: 11.6, end: 14.8, cap: 'A branch edits the policy: gate 2 stops the check with unknown.' },
  ];
  for (const s of scenes) {
    const g = hl.find((h) => h.i === s.gate);
    f.add(f.show([[s.t1 - 0.2, s.end]], f.rect(X.card, g.y, X.cardW, 40, `s-${g.role}`, { r: 10 })));
  }

  GATES.forEach((g, i) => {
    const e = EXIT[g.exit];
    const y = top(i);
    f.add(
      `<circle cx="${X.rail}" cy="${mid(i)}" r="13" class="card" style="stroke-width:1.75;stroke:var(--strong)"/>`,
      f.text(X.rail, mid(i) + 4.4, String(i + 1), { cls: 't3 b', anchor: 'middle' }),
      f.text(X.cond, y + 25, g.cond, { cls: 't2', maxW: X.pill - X.cond - 20 }),
      f.pill(X.pill, y + 7, 116, 26, g.exit, e.role, { glyph: e.glyph }),
      f.rich(X.next, y + 24.5, g.next, { cls: 't3 mu', maxW: X.card + X.cardW - X.next - 12 }),
    );
  });

  // the moving check
  f.add(f.packet(scenes.map((s) => ({ pts: [[X.rail, mid(0)], [X.rail, mid(s.gate)]], t0: s.t0, t1: s.t1 })), { role: 'engine', size: 5 }));

  // caption of each scene
  for (const s of scenes) {
    f.add(f.show([[s.t0 - 0.1, s.end]], f.text(X.card, 534, s.cap, { cls: 't2 mu' })));
  }
  return f;
}
