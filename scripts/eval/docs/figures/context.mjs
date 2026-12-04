// The engine and the systems around it.

import { Fig } from './kit.mjs';

export default function context() {
  const f = new Fig({
    file: 'architecture-context',
    title: 'The engine and its neighbors',
    desc: 'A developer or coding agent sends commands to the Archfit engine and gets a record and an exit code. A CI job runs the engine and uploads the result to the Archfit App. The engine reads the Git repository, runs language tools, and keeps facts in a cache. The engine requests changes through GitHub. The App and GitHub exchange checks and policy pull requests. The engine reads git objects and never changes the working tree. It writes a text record, JSON, or SARIF, and exits with 0 for pass, 1 for fail, or 2 for unknown.',
    h: 524,
    loop: 12,
  });
  f.stage();

  const E = { x: 322, y: 64, w: 290, h: 340 };
  const eR = E.x + E.w;
  const dev = { x: 28, y: 100, w: 202, h: 72 };
  const ci = { x: 28, y: 296, w: 202, h: 72 };
  const col = { x: 714, w: 244, h: 56 };
  const local = [76, 142, 208].map((y) => ({ ...col, y, mid: y + 28 }));
  const remote = [340, 428].map((y) => ({ ...col, y, mid: y + 28 }));

  // group boxes
  f.add(
    f.rect(700, 44, 272, 232, 'hair dash', { r: 14 }),
    f.text(716, 64, 'LOCAL', { cls: 'cap' }),
    f.rect(700, 304, 272, 192, 'hair dash', { r: 14 }),
    f.text(716, 324, 'REMOTE', { cls: 'cap' }),
  );

  // connectors first, so cards sit on top of line ends
  const lab = (x, y, s, o = {}) => f.text(x, y, s, { cls: `t3 ${o.cls ?? 'mu'}`, anchor: 'middle' });
  const gap = (dev.x + dev.w + E.x) / 2;
  const routeCI = [[ci.x + ci.w / 2, ci.y + ci.h], [ci.x + ci.w / 2, remote[1].mid], [col.x, remote[1].mid]];
  f.add(
    f.arrow([[dev.x + dev.w, 124], [E.x, 124]]),
    f.arrow([[E.x, 148], [dev.x + dev.w, 148]]),
    lab(gap, 116, 'commands'),
    lab(gap, 168, 'record'),
    f.arrow([[ci.x + ci.w, ci.y + 36], [E.x, ci.y + 36]]),
    lab(gap, ci.y + 28, 'runs'),
    f.arrow([[eR, local[0].mid], [col.x, local[0].mid]]),
    f.arrow([[eR, local[1].mid], [col.x, local[1].mid]]),
    f.arrow([[eR, local[2].mid], [col.x, local[2].mid]], { both: true }),
    lab(663, local[0].mid - 8, 'reads'),
    lab(663, local[1].mid - 8, 'runs'),
    lab(663, local[2].mid - 8, 'reads, writes'),
    f.arrow([[eR, remote[0].mid], [col.x, remote[0].mid]]),
    lab(663, remote[0].mid - 8, 'requests'),
    f.arrow(routeCI, { role: 'app' }),
    lab(420, remote[1].mid - 10, 'uploads the result', { cls: 'k-app b' }),
    f.arrow([[836, remote[0].y + col.h], [836, remote[1].y]], { role: 'app', both: true }),
    f.text(850, 414, 'checks, policy PRs', { cls: 't3 mu' }),
  );

  // callers
  f.add(
    f.node(dev.x, dev.y, dev.w, dev.h, { icon: 'user', title: 'Developer or agent', sub: 'commands and hooks' }),
    f.node(ci.x, ci.y, ci.w, ci.h, { icon: 'gear', title: 'CI job', sub: 'Archfit Action' }),
  );

  // the engine
  const ex = E.x + 20;
  const chips = (y, labels, role, mono) => {
    let x = ex;
    return labels.map((l) => {
      const c = f.chip(x, y, l, { role, mono });
      x += c.w + 8;
      return c.svg;
    });
  };
  f.add(
    f.rect(E.x, E.y, E.w, E.h, 's-engine', { r: 16 }),
    f.rect(ex, E.y + 20, 36, 36, 'card', { r: 9 }),
    f.icon('cube', ex + 8, E.y + 28, 20, 'engine'),
    f.text(ex + 48, E.y + 36, 'Archfit engine', { cls: 't1' }),
    f.text(ex + 48, E.y + 53, 'archfit CLI', { cls: 't3 mu' }),
    `<path d="M${ex} ${E.y + 80}H${E.x + E.w - 20}" class="hair"/>`,
    f.text(ex, E.y + 110, 'OUTPUT', { cls: 'cap' }),
    chips(E.y + 122, ['text record', 'JSON', 'SARIF'], 'n', false),
    f.text(ex, E.y + 180, 'EXIT CODE', { cls: 'cap' }),
    f.pill(ex, E.y + 192, 68, 28, '0 pass', 'ok'),
    f.pill(ex + 74, E.y + 192, 68, 28, '1 fail', 'bad'),
    f.pill(ex + 148, E.y + 192, 96, 28, '2 unknown', 'warn'),
    f.rect(ex, E.y + 250, 250, 64, 'card', { r: 10 }),
    f.icon('shield', ex + 12, E.y + 270, 24, 'engine'),
    f.lines(ex + 50, E.y + 276, ['Reads git objects.', 'Never changes the working tree.'], { cls: 't3 mu', lh: 17, maxW: 190 }),
  );

  // neighbors
  const cards = [
    [local[0], 'repo', 'Git repository', 'objects and history'],
    [local[1], 'terminal', 'Language tools', 'ast-grep, cargo, dotnet, go'],
    [local[2], 'db', '.archfit-cache/', 'facts and the last result'],
    [remote[0], 'pr', 'GitHub', 'pull requests, issues'],
  ];
  for (const [c, icon, title, sub] of cards) f.add(f.node(c.x, c.y, c.w, c.h, { icon, title, sub, mono: title.startsWith('.') }));
  f.add(f.node(remote[1].x, remote[1].y, col.w, col.h, { icon: 'shield', role: 'app', title: 'Archfit App', sub: 'owner decisions' }));

  // motion
  const L = (pts) => ({ pts });
  f.add(
    f.packet([{ ...L([[dev.x + dev.w, 124], [E.x, 124]]), t0: 0.4, t1: 1.3 }]),
    f.packet([{ ...L([[eR, local[0].mid], [col.x, local[0].mid]]), t0: 1.7, t1: 2.6 }]),
    f.packet([{ ...L([[eR, local[1].mid], [col.x, local[1].mid]]), t0: 1.7, t1: 2.6 }]),
    f.packet([{ ...L([[eR, local[2].mid], [col.x, local[2].mid]]), t0: 1.7, t1: 2.6 }]),
    f.packet([{ ...L([[E.x, 148], [dev.x + dev.w, 148]]), t0: 3.4, t1: 4.3 }]),
    f.packet([{ ...L([[ci.x + ci.w, ci.y + 36], [E.x, ci.y + 36]]), t0: 5.2, t1: 6.1 }]),
    f.packet([{ pts: routeCI, t0: 6.6, speed: 240 }], { role: 'app' }),
    f.packet([{ ...L([[eR, remote[0].mid], [col.x, remote[0].mid]]), t0: 10.0, t1: 10.9 }]),
  );
  return f;
}
