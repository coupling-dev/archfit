// Ports and adapters, shown on one use case: changecheck.Service.

import { Fig } from './kit.mjs';

const PORTS = [
  { port: 'Policies', icon: 'doc', title: 'Policy files', sub: 'local file, target from git objects' },
  { port: 'Repository', icon: 'repo', title: 'Git', sub: 'history and working tree' },
  { port: 'Facts', icon: 'cube', title: 'Extractors and fact cache', sub: 'checkfacts' },
  { port: 'Protection', icon: 'shield', title: 'Workflow scan', sub: 'a workflow that uses archfit-action' },
  { port: 'Store', icon: 'db', title: 'Result file', sub: '.archfit-cache/last.json' },
  { port: 'Clock', icon: 'clock', title: 'System clock', sub: 'time.Now' },
];

export default function ports() {
  const f = new Fig({
    file: 'architecture-ports',
    title: 'Ports and adapters of the check use case',
    desc: 'The changecheck use case declares six ports: Policies, Repository, Facts, Protection, Store, and Clock. In production, cmd wires a real adapter into each port: policy files from git objects, the git command line, the extractors and the fact cache, a workflow scan, a result file, and the system clock. In a unit test, the test wires an in-memory fake into each port, so the test needs no git and no tools. The use case calls core packages directly, with no port.',
    h: 560,
    loop: 10,
  });
  f.stage();

  const UC = { x: 40, y: 72, w: 240, h: 352 };
  const P = { x: 332, w: 172, h: 36 };
  const A = { x: 586, w: 360, h: 52 };
  const mid = (i) => 102 + 58 * i;
  const wire = 545;

  // use case
  f.add(
    f.rect(UC.x, UC.y, UC.w, UC.h, 'y3', { r: 16 }),
    f.icon('cube', UC.x + 18, UC.y + 18, 22, 'engine'),
    f.text(UC.x + 50, UC.y + 33, 'changecheck.Service', { cls: 't3 b m', maxW: UC.w - 60 }),
    f.lines(UC.x + 18, UC.y + 66, ['A use case states each need', 'of the outside world as a port.'], { cls: 't3 mu', lh: 16.5, maxW: UC.w - 30 }),
    `<path d="M${UC.x + 18} ${UC.y + 120}H${UC.x + UC.w - 18}" class="hair"/>`,
    f.text(UC.x + 18, UC.y + 146, 'PORT', { cls: 'cap' }),
    f.lines(UC.x + 18, UC.y + 166, ['An interface. The use case', 'owns it and calls it.'], { cls: 't3 mu', lh: 16.5 }),
    f.text(UC.x + 18, UC.y + 220, 'ADAPTER', { cls: 'cap' }),
    f.lines(UC.x + 18, UC.y + 240, ['Code that does the work', 'with a real tool or system.'], { cls: 't3 mu', lh: 16.5 }),
  );

  // the boundary that cmd wires
  f.add(
    `<path d="M${wire} 60V440" class="hair dash"/>`,
    f.text(wire, 50, 'WIRED BY cmd', { cls: 'cap', anchor: 'middle' }),
  );

  // rows
  PORTS.forEach((r, i) => {
    const y = mid(i);
    f.add(
      f.arrow([[UC.x + UC.w, y], [P.x, y]]),
      `<path d="M${P.x + P.w} ${y}H${A.x}" class="l-n dash"/>`,
      f.rect(P.x, y - P.h / 2, P.w, P.h, 's-engine', { r: 18 }),
      f.text(P.x + P.w / 2, y + 4.6, r.port, { cls: 't2 b m k-engine', anchor: 'middle', maxW: P.w - 16 }),
      `<circle cx="${A.x}" cy="${y}" r="4" class="f-n"/>`,
    );
  });

  // adapters: production, then test doubles
  const prod = PORTS.map((r, i) => f.node(A.x, mid(i) - A.h / 2, A.w, A.h, { icon: r.icon, title: r.title, sub: r.sub, mono: false })).join('');
  const fake = PORTS.map((r, i) => {
    const y = mid(i) - A.h / 2;
    return [
      f.rect(A.x, y, A.w, A.h, 'card dash'),
      f.rect(A.x + 12, y + 8, 36, 36, 'well', { r: 9 }),
      f.icon('doc', A.x + 20, y + 16, 20, 'n'),
      f.text(A.x + 58, y + 22, `fake ${r.port}`, { cls: 't2 b mu', maxW: A.w - 70 }),
      f.text(A.x + 58, y + 39, 'in memory', { cls: 't3 mu' }),
    ].join('');
  }).join('');
  const L = f.loop;
  f.add(
    f.show([[0, 4.6], [L - 0.1, L]], prod, { still: true }),
    f.show([[5.4, 9.5]], fake),
  );

  // segmented control
  const seg = { x: A.x + A.w - 240, y: 30, w: 240, h: 28 };
  f.add(
    f.rect(seg.x, seg.y, seg.w, seg.h, 'well', { r: 14 }),
    f.show([[0, 4.6], [L - 0.1, L]], f.rect(seg.x + 3, seg.y + 3, 116, seg.h - 6, 'card', { r: 11 }), { still: true }),
    f.show([[5.4, 9.5]], f.rect(seg.x + 121, seg.y + 3, 116, seg.h - 6, 'card', { r: 11 })),
    f.text(seg.x + 61, seg.y + 19, 'Production', { cls: 't3 b', anchor: 'middle' }),
    f.text(seg.x + 179, seg.y + 19, 'Unit test', { cls: 't3 b', anchor: 'middle' }),
  );

  // caption of each state
  f.add(
    f.show([[0, 4.6], [L - 0.1, L]], f.text(A.x + A.w / 2, 456, 'cmd/archfit wires a real adapter into each port.', { cls: 't2 mu', anchor: 'middle' }), { still: true }),
    f.show([[5.4, 9.5]], f.text(A.x + A.w / 2, 456, 'A test wires a fake into each port: no git, no tools.', { cls: 't2 mu', anchor: 'middle' })),
  );

  // the direct call
  f.add(
    f.arrow([[UC.x + UC.w / 2, UC.y + UC.h], [UC.x + UC.w / 2, 480]]),
    f.node(UC.x, 480, UC.w, 56, { icon: 'cube', role: 'engine', title: 'Core packages', sub: 'called directly: no port', solid: false }),
    f.text(UC.x + UC.w + 24, 512, 'A port for a pure decision only hides the call.', { cls: 't2 mu' }),
  );
  return f;
}
