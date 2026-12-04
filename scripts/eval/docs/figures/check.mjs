// How `archfit check` gives a status: one policy judges two trees, and the
// count compares the head with the base. Three scenes share one loop. The
// static frame is the first scene.

import { Fig } from './kit.mjs';

const SCENE = 6;

export default function check() {
  const f = new Fig({
    file: 'architecture-check',
    title: 'How archfit check gives a change its status',
    desc: 'The policy from the target branch judges two trees: the merge base and the head. The facts of each tree are read and cached by tree id. Every rule gives errors by key on each tree. The count compares the head with the base. No new error gives pass. An added error gives fail. A missing fact for a changed file gives unknown.',
    h: 508,
    loop: SCENE * 3,
  });
  f.stage();

  const C1 = { x: 28, w: 206 };
  const C2 = { x: 284, w: 196 };
  const C3 = { x: 530, w: 230 };
  const C4 = { x: 800, w: 172 };
  const rows = { policy: 56, base: 160, head: 288 };
  const mid = (y) => y + 30;

  f.add(
    f.text(C1.x, 36, 'INPUTS', { cls: 'cap' }),
    f.text(C2.x, 36, 'FACTS OF EACH TREE', { cls: 'cap' }),
    f.text(C3.x, 36, 'ERRORS BY KEY', { cls: 'cap' }),
    f.text(C4.x, 36, 'STATUS OF THE CHANGE', { cls: 'cap' }),
  );

  // connectors
  f.add(
    f.arrow([[C1.x + C1.w, mid(rows.policy)], [C3.x + C3.w / 2, mid(rows.policy)], [C3.x + C3.w / 2, 140]], { role: 'app' }),
    f.arrow([[C1.x + C1.w, mid(rows.base)], [C2.x, mid(rows.base)]]),
    f.arrow([[C2.x + C2.w, mid(rows.base)], [C3.x, mid(rows.base)]]),
    f.arrow([[C1.x + C1.w, mid(rows.head)], [C2.x, mid(rows.head)]]),
    f.arrow([[C2.x + C2.w, mid(rows.head)], [C3.x, mid(rows.head)]]),
    f.arrow([[C3.x + C3.w, 190], [C4.x, 190]]),
    f.arrow([[C4.x + C4.w / 2, 240], [C4.x + C4.w / 2, 262]]),
    `<path d="M${C2.x + C2.w / 2} ${rows.base + 60}V232M${C2.x + C2.w / 2} 276V${rows.head}" class="l-n dash"/>`,
  );

  // inputs and facts
  f.add(
    f.node(C1.x, rows.policy, C1.w, 60, { icon: 'lock', role: 'app', title: 'Policy', sub: 'from the target branch' }),
    f.node(C1.x, rows.base, C1.w, 60, { icon: 'repo', title: 'Merge base', sub: 'tree from git objects' }),
    f.node(C1.x, rows.head, C1.w, 60, { icon: 'pr', title: 'Head', sub: 'the working tree' }),
    f.node(C2.x, rows.base, C2.w, 60, { icon: 'cube', title: 'Read facts', sub: 'imports, files, literals' }),
    f.node(C2.x, rows.head, C2.w, 60, { icon: 'cube', title: 'Read facts', sub: 'imports, files, literals' }),
    f.rect(C2.x, 232, C2.w, 44, 'card dash', { r: 10 }),
    f.icon('db', C2.x + 14, 244, 20, 'n'),
    f.text(C2.x + 44, 259, 'fact cache, by tree id', { cls: 't3 mu', maxW: C2.w - 54 }),
  );

  // the judge: a small table of error keys
  const J = { x: C3.x, y: 140, w: C3.w, h: 224 };
  const col = { key: J.x + 16, base: J.x + 150, head: J.x + 196 };
  const rowY = [240, 266, 292];
  f.add(
    f.rect(J.x, J.y, J.w, J.h, 'card'),
    f.text(J.x + 16, J.y + 27, 'Judge every rule', { cls: 't1' }),
    f.text(J.x + 16, J.y + 45, 'the same policy on both trees', { cls: 't3 mu' }),
    f.text(col.key, 210, 'error key', { cls: 't3 fa' }),
    f.text(col.base, 210, 'base', { cls: 't3 fa', anchor: 'middle' }),
    f.text(col.head, 210, 'head', { cls: 't3 fa', anchor: 'middle' }),
    `<path d="M${J.x + 12} 217H${J.x + J.w - 12}" class="hair"/>`,
  );
  const rowRect = (i, role) => f.rect(J.x + 8, rowY[i] - 17, J.w - 16, 25, `s-${role}`, { r: 7 });
  f.add(
    f.show([[SCENE + 2.2, SCENE * 2 - 0.1]], rowRect(1, 'bad')),
    f.show([[SCENE * 2 + 2.2, SCENE * 3 - 0.1]], rowRect(2, 'warn')),
  );
  const keys = ['layers a → b', 'graph api → db', 'unknown items'];
  keys.forEach((k, i) => f.add(f.text(col.key, rowY[i], k, { cls: 't3 m' }), f.text(col.base, rowY[i], i === 0 ? '2' : '0', { cls: 't3 m', anchor: 'middle' })));
  const head = (i, text, role) => f.text(col.head, rowY[i], text, { cls: `t3 m${role ? ` b k-${role}` : ''}`, anchor: 'middle' });
  const win = (s) => [[s * SCENE + 2.0, s * SCENE + SCENE - 0.1]];
  f.add(
    head(0, '2'),
    f.show([[0, SCENE], [SCENE * 2, SCENE * 3]], head(1, '0'), { still: true }),
    f.show(win(1), head(1, '1', 'bad')),
    f.show([[0, SCENE * 2]], head(2, '0'), { still: true }),
    f.show(win(2), head(2, '1', 'warn')),
    f.lines(J.x + 16, 326, ['An exception removes the errors', 'it covers, before the count.'], { cls: 't3 fa', lh: 16.5, maxW: J.w - 28 }),
  );

  // the count
  f.add(
    f.rect(C4.x, 140, C4.w, 100, 'card'),
    f.text(C4.x + 16, 168, 'Count', { cls: 't1' }),
    f.lines(C4.x + 16, 188, ['head against base,', 'by key. A new key or', 'more sites is added.'], { cls: 't3 mu', lh: 16.5, maxW: C4.w - 24 }),
  );

  // status of each scene
  const status = [
    { role: 'ok', glyph: 'check', label: 'pass · exit 0', next: [[['m', 'archfit: pass']]] },
    { role: 'bad', glyph: 'cross', label: 'fail · exit 1', next: [[['', 'next: fix the code, or run']], [['m', 'archfit request']]] },
    { role: 'warn', glyph: 'question', label: 'unknown · exit 2', next: [[['', 'next: install ast-grep:']], [['m', '<analyzer setup URL>']]] },
  ];
  status.forEach((s, i) => {
    const t0 = i * SCENE + 3.0;
    const inner = [
      f.pill(C4.x, 262, C4.w, 40, s.label, s.role, { glyph: s.glyph }),
      ...s.next.map((parts, k) => f.rich(C4.x + C4.w / 2, 326 + k * 17, parts, { cls: 't3 mu', anchor: 'middle', maxW: C4.w + 24 })),
    ].join('');
    f.add(f.show([[t0, i * SCENE + SCENE - 0.1]], inner, { still: i === 0 }));
  });
  f.add(
    f.show([[SCENE * 2 + 1.6, SCENE * 3 - 0.1]], f.pill(C2.x + 14, 358, 168, 26, 'unknown item: tool', 'warn', { glyph: 'question' })),
  );

  // scene chips
  const chips = [
    { n: 1, role: 'ok', t: 'No new error', s: 'head keys match the base' },
    { n: 2, role: 'bad', t: 'The change adds an error', s: 'graph api → db: 0 on base, 1 on head' },
    { n: 3, role: 'warn', t: 'A fact is missing', s: 'no ast-grep for a file the change edits' },
  ];
  chips.forEach((c, i) => {
    const x = 28 + i * 322;
    const y = 404;
    const body = (role) => [
      f.badge(x + 26, y + 31, c.n, role),
      f.text(x + 50, y + 28, c.t, { cls: 't2 b', maxW: 240 }),
      f.text(x + 50, y + 46, c.s, { cls: 't3 mu', maxW: 240 }),
    ].join('');
    f.add(f.rect(x, y, 300, 62, 'card'), body('mute'));
    f.add(f.show([[i * SCENE + 0.1, i * SCENE + SCENE - 0.1]], f.rect(x, y, 300, 62, `s-${c.role}`) + body(c.role), { still: i === 0 }));
  });
  f.add(f.text(500, 494, 'Illustration: the module names are examples. Both trees come from git objects, so the working tree does not change.', { cls: 't3 fa', anchor: 'middle' }));

  // motion: data flows along the arrows in each scene
  const hop = (a, b, t0, t1) => ({ pts: [a, b], t0, t1 });
  const legs = (build) => [0, 1, 2].flatMap((s) => build(s * SCENE));
  f.add(
    f.packet(legs((T) => [{ pts: [[C1.x + C1.w, mid(rows.policy)], [C3.x + C3.w / 2, mid(rows.policy)], [C3.x + C3.w / 2, 140]], t0: T + 0.3, t1: T + 1.9 }]), { role: 'app' }),
    f.packet(legs((T) => [
      hop([C1.x + C1.w, mid(rows.base)], [C2.x, mid(rows.base)], T + 0.3, T + 0.8),
      hop([C2.x + C2.w, mid(rows.base)], [C3.x, mid(rows.base)], T + 1.3, T + 1.8),
    ])),
    f.packet(legs((T) => [
      hop([C1.x + C1.w, mid(rows.head)], [C2.x, mid(rows.head)], T + 0.5, T + 1.0),
      hop([C2.x + C2.w, mid(rows.head)], [C3.x, mid(rows.head)], T + 1.5, T + 2.0),
    ])),
    f.packet(legs((T) => [hop([C3.x + C3.w, 190], [C4.x, 190], T + 2.5, T + 3.0)])),
  );
  return f;
}
