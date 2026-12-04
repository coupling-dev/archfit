// From a failed check to an owner decision. The engine stops at the request:
// the App owns the answer and the policy pull request.

import { Fig } from './kit.mjs';

const LANES = [
  { icon: 'user', role: 'n', name: 'Developer', sub: 'or agent' },
  { icon: 'cube', role: 'engine', name: 'Engine', sub: 'archfit CLI' },
  { icon: 'pr', role: 'n', name: 'GitHub', sub: 'PRs, issues' },
  { icon: 'shield', role: 'app', name: 'App', sub: 'and owner' },
];

const STEPS = [
  { lane: 1, title: 'Check fails', sub: [['', 'next: request']], pill: ['fail', 'bad'] },
  { lane: 0, title: 'Developer asks', sub: [['m', 'archfit request']] },
  { lane: 2, title: 'PR comment', sub: [['', 'with the reason']] },
  { lane: 3, title: 'Owner decides', sub: [['', 'approve or reject']], owner: true },
  { lane: 2, title: 'Policy PR merges', sub: [['', 'the rule changes']] },
  { lane: 1, title: 'Check runs again', sub: [['', 'under the new policy']], pill: ['pass', 'ok'] },
];

export default function owner() {
  const f = new Fig({
    file: 'architecture-owner',
    title: 'From a failed check to an owner decision',
    desc: 'Six steps across four lanes. The engine reports fail and the next step, archfit request. The developer or agent runs archfit request with a reason. The engine comments on the pull request on GitHub. The Archfit App shows the request to the policy owner, who approves, approves until a date, or rejects. The policy pull request merges. The Action runs the check again under the new policy. The engine stops at the request. The App owns the answer and the policy pull request.',
    h: 524,
    loop: 16,
  });
  f.stage();

  const laneTop = (i) => 60 + 104 * i;
  const CARD = { w: 148, h: 64 };
  const cxOf = (k) => 266 + 124 * k;
  const cardTop = (s) => laneTop(s.lane) + 16;

  // lanes
  LANES.forEach((l, i) => {
    const y = laneTop(i);
    f.add(
      f.rect(28, y, 944, 96, 'card', { r: 14 }),
      `<path d="M178 ${y + 12}V${y + 84}" class="hair"/>`,
      f.rect(44, y + 30, 36, 36, l.role === 'n' ? 'well' : `s-${l.role}`, { r: 9 }),
      f.icon(l.icon, 52, y + 38, 20, l.role),
      f.text(92, y + 46, l.name, { cls: 't2 b', maxW: 80 }),
      f.text(92, y + 63, l.sub, { cls: 't3 mu', maxW: 80 }),
    );
  });

  // connectors
  const path = (k) => {
    const a = STEPS[k];
    const b = STEPS[k + 1];
    const ya = cardTop(a) + CARD.h / 2;
    const yb = b.lane > a.lane ? cardTop(b) : cardTop(b) + CARD.h;
    return [[cxOf(k) + CARD.w / 2, ya], [cxOf(k + 1), ya], [cxOf(k + 1), yb]];
  };
  const paths = STEPS.slice(0, -1).map((_, k) => path(k));
  paths.forEach((p, k) => f.add(f.arrow(p, { role: k === 2 || k === 3 ? 'app' : 'n', r: 10 })));

  // steps
  STEPS.forEach((s, k) => {
    const x = cxOf(k) - CARD.w / 2;
    const y = cardTop(s);
    const role = s.lane === 1 ? 'engine' : s.owner ? 'app' : 'n';
    f.add(
      f.rect(x, y, CARD.w, CARD.h, role === 'n' ? 'card' : `s-${role}`),
      f.text(x + 16, y + 27, s.title, { cls: 't2 b', maxW: CARD.w - 28 }),
      f.rich(x + 16, y + 46, s.sub, { cls: 't3 mu', maxW: CARD.w - 28 }),
      f.badge(x + 2, y + 2, k + 1, s.owner ? 'app' : 'engine'),
      s.pill && f.pill(x + CARD.w - 56, y - 11, 52, 22, s.pill[0], s.pill[1]),
    );
  });

  f.add(f.text(500, 502, 'The engine stops at the request. The Archfit App keeps the answer and the policy pull request.', { cls: 't3 fa', anchor: 'middle' }));

  // motion
  const T = (k) => 0.4 + 2.4 * k;
  STEPS.forEach((s, k) => {
    const x = cxOf(k) - CARD.w / 2;
    f.add(f.show([[T(k), T(k) + 1.9]], f.rect(x - 4, cardTop(s) - 4, CARD.w + 8, CARD.h + 8, `ring-${s.owner ? 'app' : 'engine'}`, { r: 15 })));
  });
  f.add(f.packet(paths.map((pts, k) => ({ pts, t0: T(k) + 1.0, t1: T(k) + 2.2, r: 10 }))));
  return f;
}
