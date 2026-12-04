// The fact cache: one key function, one lookup, and the limits.
// The cache changes the cost of extraction, never the completeness of evidence.

import { Fig, wrap } from './kit.mjs';

const PARTS = ['schema version', 'analyzer', 'tool version', 'config slice', 'input tree'];

// What each user of the key puts in the parts. The schema version is shared.
const USERS = [
  { icon: 'terminal', name: 'check', sub: 'per tree', cells: ['checkfacts', 'engine and ast-grep versions', 'policy settings and Go build settings', 'git tree id'] },
  { icon: 'doc', name: 'report', sub: 'per analyzer', cells: ['each analyzer', 'the version of that tool', 'the part of the policy it reads', 'hash of the file contents'] },
];

export default function cache() {
  const H = 596;
  const f = new Fig({
    file: 'architecture-cache',
    title: 'The fact cache',
    desc: 'One key function gives the key of an entry: a SHA-256 digest of the schema version, the analyzer, the tool version, the config slice, and the input tree. The check fills the parts with checkfacts, the engine and ast-grep versions, the policy settings and Go build settings, and the git tree id. The report fills them with each analyzer, the version of that tool, the part of the policy that the analyzer reads, and a hash of the file contents. A lookup on a hit returns the facts. On a miss, the engine writes the tree from git objects to a temporary directory, the extractors read it, and the engine saves the entry unless the read had a tool or base item. An analyzer input over 20,000 filesystem entries, 64 directory levels, or 32 MiB gets no key. The cache keeps at most 1 GiB and then evicts to 768 MiB.',
    h: H,
    loop: 12,
  });
  f.stage();

  // one key, five parts
  const COL0 = 200;
  const CW = 152;
  const colX = (i) => COL0 + CW * i;
  const colC = (i) => colX(i) + CW / 2;
  const G = { y: 86, rowH: 62 };
  f.add(f.text(28, 36, 'ONE KEY FUNCTION, FIVE PARTS', { cls: 'cap' }));
  f.add(f.text(COL0 - 14, 69, 'SHA-256 OF', { cls: 'cap', anchor: 'end' }));
  PARTS.forEach((p, i) => {
    const c = f.chip(colC(i), 52, p, { role: 'engine', center: true });
    f.add(c.svg);
    if (i < PARTS.length - 1) f.add(f.text(colX(i + 1), 69, '+', { cls: 't2 b fa', anchor: 'middle' }));
  });
  const gridH = G.rowH * USERS.length;
  f.add(
    f.rect(28, G.y, 944, gridH, 'card'),
    `<path d="M${COL0} ${G.y + 12}V${G.y + gridH - 12}" class="hair"/>`,
    [1, 2, 3, 4].map((i) => `<path d="M${colX(i)} ${G.y + 12}V${G.y + gridH - 12}" class="hair"/>`),
    `<path d="M44 ${G.y + G.rowH}H${COL0} M${colX(1)} ${G.y + G.rowH}H956" class="hair"/>`,
    f.lines(colC(0), G.y + gridH / 2 - 4, ['one value', 'for every key'], { cls: 't3 mu', anchor: 'middle', lh: 17 }),
  );
  USERS.forEach((u, r) => {
    const y = G.y + G.rowH * r;
    f.add(
      f.rect(44, y + 15, 32, 32, 'well', { r: 9 }),
      f.icon(u.icon, 50, y + 21, 20, 'n'),
      f.text(88, y + 28, u.name, { cls: 't2 b m', maxW: 100 }),
      f.text(88, y + 45, u.sub, { cls: 't3 mu', maxW: 100 }),
    );
    u.cells.forEach((text, k) => {
      const lines = wrap(text, CW - 24, 't3');
      if (lines.length > 3) throw new Error(`cache: cell "${text}" is too long`);
      f.add(f.lines(colC(k + 1), y + G.rowH / 2 + 4 - ((lines.length - 1) * 16.5) / 2, lines, { cls: 't3', anchor: 'middle', lh: 16.5 }));
    });
  });

  // one lookup, in the check
  const dy = G.y + gridH + 20 - 226; // the lookup caption sits 20 below the grid
  const Y = (v) => v + dy;
  f.add(f.text(28, Y(226), 'ONE LOOKUP IN THE CHECK', { cls: 'cap' }));
  const D = { x: 36, y: Y(288), w: 204, h: 48 };
  const hitY = Y(262);
  const missY = Y(362);
  const split = 268;
  const hit = [[D.x + D.w, Y(312)], [split, Y(312)], [split, hitY], [820, hitY]];
  const miss = [[D.x + D.w, Y(312)], [split, Y(312)], [split, missY], [300, missY]];
  const A = { x: 300, y: Y(338), w: 240, h: 48 };
  const B = { x: 580, y: Y(338), w: 200, h: 48 };
  const S = { x: 580, y: Y(408), w: 200, h: 48 };
  const FACTS = { x: 820, y: Y(240), w: 152, h: 140 };

  f.add(
    f.arrow(hit),
    f.arrow(miss),
    f.arrow([[A.x + A.w, missY], [B.x, missY]]),
    f.arrow([[B.x + B.w, missY], [FACTS.x, missY]]),
    f.arrow([[B.x + B.w / 2, B.y + B.h], [S.x + S.w / 2, S.y]]),
  );
  // data flows behind the cards, so a card hides the dot as it passes through
  f.add(
    f.packet([{ pts: hit, t0: 0.6, speed: 260 }]),
    f.packet([{ pts: [...miss, [FACTS.x, missY]], t0: 4.6, speed: 190 }]),
    f.packet([{ pts: [[S.x + S.w / 2, B.y + B.h], [S.x + S.w / 2, S.y]], t0: 7.5, t1: 8.1 }]),
  );
  const hitChip = f.chip(split, Y(276), 'hit', { role: 'ok', center: true });
  const missChip = f.chip(split, Y(326), 'miss', { role: 'warn', center: true });
  f.add(
    f.node(D.x, D.y, D.w, D.h, { icon: 'question', title: 'Entry in the cache?' }),
    hitChip.svg,
    missChip.svg,
    f.node(A.x, A.y, A.w, A.h, { icon: 'folder', title: 'Write the tree', sub: 'from git objects, to a temp dir' }),
    f.node(B.x, B.y, B.w, B.h, { icon: 'cube', title: 'Extractors read it', sub: 'the temp directory' }),
    f.node(S.x, S.y, S.w, S.h, { icon: 'db', title: 'Save the entry', sub: 'under facts/' }),
    f.lines(S.x + S.w + 20, S.y + 22, ['Not saved when the read', 'had a tool or base item.'], { cls: 't3 fa', lh: 16.5 }),
    f.rect(FACTS.x, FACTS.y, FACTS.w, FACTS.h, 's-ok'),
    f.rect(FACTS.x + FACTS.w / 2 - 20, FACTS.y + 16, 40, 40, 'card', { r: 11 }),
    f.icon('cube', FACTS.x + FACTS.w / 2 - 10, FACTS.y + 26, 20, 'ok'),
    f.text(FACTS.x + FACTS.w / 2, FACTS.y + 88, 'Facts', { cls: 't1', anchor: 'middle' }),
    f.lines(FACTS.x + FACTS.w / 2, FACTS.y + 108, ['same facts,', 'lower cost'], { cls: 't3 mu', anchor: 'middle', lh: 16 }),
  );

  // limits
  f.add(
    f.text(28, Y(480), 'NO KEY FOR AN ANALYZER INPUT OVER', { cls: 'cap' }),
    f.text(748, Y(480), 'THE STORE KEEPS AT MOST', { cls: 'cap' }),
  );
  const tiles = [
    ['20,000', 'filesystem entries'],
    ['64', 'directory levels'],
    ['32 MiB', 'of file content'],
    ['1 GiB', 'then evicts to 768 MiB'],
  ];
  tiles.forEach(([big, cap], i) => {
    const x = 28 + 240 * i;
    f.add(
      f.rect(x, Y(492), 224, 66, 'card'),
      f.text(x + 18, Y(527), big, { cls: 't0 m', maxW: 190 }),
      f.text(x + 18, Y(548), cap, { cls: 't3 mu', maxW: 190 }),
    );
  });
  const bottom = Y(492) + 66;
  if (bottom + 16 > H) throw new Error(`cache: the content ends at ${bottom}; the figure is ${H} high`);
  return f;
}
