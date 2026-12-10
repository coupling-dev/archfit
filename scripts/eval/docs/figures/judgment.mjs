// One judgment for every entry point: many paths merge into change.Judge.

import { Fig, wrap } from './kit.mjs';

export default function judgment() {
  const f = new Fig({
    file: 'architecture-judgment',
    title: 'One judgment for every entry point',
    desc: 'Seven entry points reach the four use cases that judge. The post-tool-use hook runs importcheck, which calls canquery. archfit can runs canquery. The stop hook, the pre-commit hook, archfit check, and archfit replay run changecheck, which calls count.Assess. archfit report runs repostate, which calls count.Stand. Both count functions call change.Evaluate. canquery and change.Evaluate both end at change.Judge, which judges one dependency.',
    h: 524,
    loop: 16,
  });
  f.stage();

  const cx = (i) => 92 + 136 * i;
  const Y = { entry: 40, use: 148, count: 244, eval: 336, judge: 428 };
  const H = { entry: 68, node: 52 };
  const J = { x: 650, w: 176 };
  const jc = J.x + J.w / 2;
  const pos = {
    importcheck: { c: cx(0), w: 116 },
    canquery: { c: cx(1), w: 116 },
    changecheck: { c: 568, w: 150 },
    repostate: { c: cx(6), w: 130 },
    assess: { c: 568, w: 150 },
    stand: { c: cx(6), w: 130 },
  };

  // connectors, drawn first
  const stub = (x, y1, y2) => `<path d="M${x} ${y1}V${y2}" class="l-n"/>`;
  const bus = (x1, x2, y) => `<path d="M${x1} ${y}H${x2}" class="l-n"/>`;
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3" class="f-n"/>`;
  const e = Y.entry + H.entry;
  f.add(
    f.arrow([[cx(0), e], [cx(0), Y.use]]),
    f.arrow([[cx(1), e], [cx(1), Y.use]]),
    f.arrow([[cx(0), Y.use + H.node], [cx(0), Y.use + H.node + 16], [204, Y.use + H.node + 16], [204, Y.use + H.node]]),
    f.text(148, Y.use + H.node + 34, 'calls', { cls: 't3 fa', anchor: 'middle' }),
    [2, 3, 4, 5].map((i) => stub(cx(i), e, 128)),
    bus(cx(2), cx(5), 128),
    [2, 3, 4, 5].map((i) => dot(cx(i), 128)),
    f.arrow([[568, 128], [568, Y.use]]),
    f.arrow([[cx(6), e], [cx(6), Y.use]]),
    f.arrow([[568, Y.use + H.node], [568, Y.count]]),
    f.arrow([[cx(6), Y.use + H.node], [cx(6), Y.count]]),
    stub(568, Y.count + H.node, 316),
    stub(cx(6), Y.count + H.node, 316),
    bus(568, cx(6), 316),
    f.arrow([[jc, 316], [jc, Y.eval]]),
    f.arrow([[jc, Y.eval + H.node], [jc, Y.judge]]),
    f.arrow([[252, Y.use + H.node], [252, Y.judge + 26], [J.x, Y.judge + 26]]),
  );

  // entry points
  const entries = [
    ['user', 'post-tool-use', 'agent hook', false],
    ['terminal', 'archfit can', 'one import', true],
    ['user', 'stop', 'agent hook', false],
    ['repo', 'pre-commit', 'git hook', false],
    ['terminal', 'archfit check', 'one change', true],
    ['terminal', 'archfit replay', 'past changes', true],
    ['terminal', 'archfit report', 'the repository', true],
  ];
  entries.forEach(([icon, name, sub, mono], i) => {
    const x = cx(i) - 61;
    f.add(
      f.rect(x, Y.entry, 122, H.entry, 'card'),
      f.icon(icon, cx(i) - 10, Y.entry + 9, 20, 'n'),
      f.text(cx(i), Y.entry + 44, name, { cls: `t3 b${mono ? ' m' : ''}`, anchor: 'middle', maxW: 112 }),
      f.text(cx(i), Y.entry + 59, sub, { cls: 't3 mu', anchor: 'middle', maxW: 112 }),
    );
  });

  // use cases and core functions
  const box = (id, cxx, w, y, name, sub, level) => {
    const lines = [
      f.rect(cxx - w / 2, y, w, H.node, `y${level}`),
      f.text(cxx, y + 22, name, { cls: 't3 b m', anchor: 'middle', maxW: w - 10 }),
      f.text(cxx, y + 39, sub, { cls: 't3', anchor: 'middle', maxW: w - 10 }),
    ];
    f.add(lines);
    return { x: cxx - w / 2, y, w };
  };
  box('importcheck', cx(0), 116, Y.use, 'importcheck', 'after an edit', 3);
  box('canquery', cx(1), 116, Y.use, 'canquery', 'one import', 3);
  box('changecheck', 568, 150, Y.use, 'changecheck', 'base and head', 3);
  box('repostate', cx(6), 130, Y.use, 'repostate', 'one tree', 3);
  box('assess', 568, 150, Y.count, 'count.Assess', 'two trees', 4);
  box('stand', cx(6), 130, Y.count, 'count.Stand', 'one tree', 4);
  box('eval', jc, J.w, Y.eval, 'change.Evaluate', 'every import of a tree', 4);
  box('judge', jc, J.w, Y.judge, 'change.Judge', 'one dependency', 4);

  // the lesson, on the left
  const note = { x: 28, y: 248, w: 208, h: 196 };
  const p1 = wrap('archfit can and archfit check give the same answer for the same import.', 176, 't3');
  const p2 = wrap('can cannot see a cycle that a new import closes. Only change.Evaluate sees cycles.', 152, 't3');
  f.add(
    f.rect(note.x, note.y, note.w, note.h, 'card'),
    f.icon('equal', note.x + 14, note.y + 14, 20, 'engine'),
    f.text(note.x + 42, note.y + 30, 'One rule code', { cls: 't2 b' }),
    f.lines(note.x + 16, note.y + 56, p1, { cls: 't3 mu', lh: 16.5 }),
    f.icon('warn', note.x + 14, note.y + 56 + p1.length * 16.5 + 8, 18, 'warn'),
    f.lines(note.x + 40, note.y + 56 + p1.length * 16.5 + 22, p2, { cls: 't3 mu', lh: 16.5, maxW: 160 }),
  );

  // legend
  const ly = 494;
  let lx = 28;
  f.add(f.text(lx, ly + 15, 'LAYER', { cls: 'cap' }));
  lx += 62;
  const tags = [['application', 3], ['core', 4]];
  f.add(f.rect(lx, ly, 96, 22, 'card', { r: 11 }), f.text(lx + 48, ly + 15, 'entry point', { cls: 't3', anchor: 'middle' }));
  lx += 106;
  for (const [label, level] of tags) {
    const t = f.layerTag(lx, ly, label, level);
    f.add(t.svg);
    lx += t.w + 10;
  }

  // motion
  const ring = (t) => f.show([[t - 0.1, t + 0.9]], f.rect(J.x - 4, Y.judge - 4, J.w + 8, H.node + 8, 'ring-engine', { r: 14 }));
  const leg = (pts, t0, t1) => ({ pts, t0, t1 });
  const toJudge = [[252, Y.use + H.node], [252, Y.judge + 26], [J.x, Y.judge + 26]];
  const viaEval = (from, T) => [
    leg([[from, Y.count + H.node], [from, 316], [jc, 316], [jc, Y.eval]], T, T + 0.9),
    leg([[jc, Y.eval + H.node], [jc, Y.judge]], T + 1.0, T + 1.6),
  ];
  f.add(
    f.packet([
      leg([[cx(0), e], [cx(0), Y.use]], 0.3, 0.9),
      leg([[cx(0), Y.use + H.node], [cx(0), Y.use + H.node + 16], [204, Y.use + H.node + 16], [204, Y.use + H.node]], 1.0, 1.9),
      leg(toJudge, 2.0, 3.7),
      leg([[cx(4), e], [cx(4), 128], [568, 128], [568, Y.use]], 5.6, 6.4),
      leg([[568, Y.use + H.node], [568, Y.count]], 6.5, 7.1),
      ...viaEval(568, 7.2),
      leg([[cx(6), e], [cx(6), Y.use]], 10.6, 11.2),
      leg([[cx(6), Y.use + H.node], [cx(6), Y.count]], 11.3, 11.9),
      ...viaEval(cx(6), 12.0),
    ]),
    ring(3.7),
    ring(8.8),
    ring(13.6),
  );
  return f;
}
