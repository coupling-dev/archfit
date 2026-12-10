// What each status means, and what you do. This module imports only the kit.

import { Fig, wrap } from './kit.mjs';

const CARDS = [
  { role: 'ok', pill: 'pass', side: 'exit 0', mono: true, body: 'The change adds nothing that a rule forbids.', you: 'You: merge as usual.' },
  { role: 'bad', pill: 'fail', side: 'exit 1', mono: true, body: 'An error, or an exception that expired.', you: 'You: fix it, or ask an owner.' },
  { role: 'warn', pill: 'unknown', side: 'exit 2', mono: true, body: 'No verdict: the base, the policy, a tool, or an import. It is not a pass.', you: 'You: do what next: says.' },
  { role: 'app', pill: 'waiting', side: 'App only', mono: false, body: 'An open request covers each error. Required mode only.', you: 'You: wait for the owner.' },
];

export default function status() {
  const f = new Fig({
    file: 'status',
    title: 'The four statuses and what you do',
    desc: 'Four statuses. pass, exit 0: the change adds nothing that a rule forbids, so you merge as usual. fail, exit 1: the change adds an error, or an exception expired, so you fix it or ask an owner. unknown, exit 2: there is no verdict because of the base, the policy, a tool, or an import, and it is not a pass, so you do what next: says. waiting, only in the Archfit App in required mode: an open request covers each error, so you wait for the owner. In advisory mode, archfit/gate reports on each pull request and no ruleset requires it. In required mode, a branch ruleset blocks the merge until the status is pass.',
    h: 308,
  });
  f.stage();
  const W = 226;
  CARDS.forEach((c, i) => {
    const x = 32 + i * (W + 10);
    const pw = c.pill === 'unknown' || c.pill === 'waiting' ? 92 : 64;
    const body = wrap(c.body, W - 32, 't2');
    f.add(
      f.rect(x, 30, W, 176, 'card'),
      f.pill(x + 16, 46, pw, 26, c.pill, c.role, { size: 13 }),
      f.text(x + 16 + pw + 10, 64, c.side, { cls: `t3${c.mono ? ' m' : ''} mu`, maxW: W - pw - 42 }),
      f.lines(x + 16, 100, body, { cls: 't2', lh: 18, maxW: W - 32 }),
      f.text(x + 16, 186, c.you, { cls: 't2 b', maxW: W - 32 }),
    );
  });
  f.add(
    f.rect(32, 222, 936, 62, 'well', { r: 10 }),
    f.rich(52, 247, [['b', 'advisory'], ['', ': archfit/gate reports on each pull request. No ruleset requires it.']], { cls: 't2', maxW: 880 }),
    f.rich(52, 269, [['b', 'required'], ['', ': a branch ruleset blocks the merge until the status is pass.']], { cls: 't2', maxW: 880 }),
  );
  return f;
}
