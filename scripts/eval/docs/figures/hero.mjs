// The hero of README.md: one change, one rule, three outcomes.
// The balances are the values of the coupling rule for a high-volatility target:
// intrusive 2, contract 9, with min_balance 7 (internal/relationship/scoring,
// internal/assessment/change). The records are shortened from `archfit check`.

import { Fig } from './kit.mjs';

export default function hero() {
  const f = new Fig({
    file: 'hero',
    title: 'Archfit checks a change against declared module boundaries',
    desc: 'A module map and three command records. The orders module adds a dependency on billing/ledger, which is not in the public API of billing. Archfit scores it 2 out of 10, and the check gives fail. The author uses billing/api instead. It scores 9 out of 10, and the check gives pass. A boundary that must move goes to an owner as a request. The owner changes the policy in a reviewed pull request.',
    h: 470,
    loop: 18,
  });
  f.stage();

  const S1 = [[0.2, 6.8]];
  const S2 = [[7.2, 12.0]];
  const S3 = [[12.4, 17.8]];

  const O = { x: 60, y: 112, w: 150, h: 76 };
  const B = { x: 378, y: 66, w: 262, h: 172 };
  const rowX = B.x + 16;
  const rowW = B.w - 32;
  const led = { y: 112, h: 44 };
  const api = { y: 180, h: 44 };
  const own = { x: 740, y: 146, w: 200, h: 80 };

  const pBad = [[O.x + O.w, 134], [rowX - 2, 134]];
  const pOk = [[O.x + O.w, 168], [250, 168], [250, 202], [rowX - 2, 202]];
  const pAsk = [[O.x + O.w / 2, O.y + O.h + 2], [O.x + O.w / 2, 262], [own.x + own.w / 2, 262], [own.x + own.w / 2, own.y + own.h + 2]];
  const pOwner = [[own.x, 186], [B.x + B.w + 2, 186]];

  f.add(
    f.text(40, 42, 'THE MODULE MAP, DECLARED IN .archfit.yaml', { cls: 'cap' }),
    // modules
    f.rect(O.x, O.y, O.w, O.h, 'card'),
    f.text(O.x + 18, O.y + 34, 'orders', { cls: 't1 m' }),
    f.text(O.x + 18, O.y + 56, 'your change', { cls: 't3 mu', maxW: O.w - 24 }),
    f.rect(B.x, B.y, B.w, B.h, 'card', { r: 14 }),
    f.text(B.x + 16, B.y + 30, 'billing', { cls: 't1 m' }),
  );
  const vol = f.chip(0, 0, 'volatility: high', { role: 'warn', mono: true });
  f.add(
    `<g transform="translate(${B.x + B.w - 16 - vol.w} ${B.y + 12})">${vol.svg}</g>`,
    f.rect(rowX, api.y, rowW, api.h, 's-engine', { r: 10 }),
    f.text(rowX + 14, api.y + 27, 'billing/api', { cls: 't2 b m' }),
    f.text(rowX + rowW - 14, api.y + 26, 'public', { cls: 't3 b k-engine', anchor: 'end' }),
    f.rect(rowX, led.y, rowW, led.h, 'card dash', { r: 10 }),
    f.text(rowX + 14, led.y + 27, 'billing/ledger', { cls: 't2 b m' }),
    f.text(rowX + rowW - 14, led.y + 26, 'inside', { cls: 't3 mu', anchor: 'end' }),
    f.node(own.x, own.y, own.w, own.h, { icon: 'key', role: 'app', title: 'owner', sub: 'reviews a policy PR' }),
  );

  // the three paths, each with its outcome in words
  const outcome = (cx, y, num, word, role) =>
    `<g>${f.badge(cx - 22, y, num, role)}<text x="${cx - 6}" y="${y + 4.6}" class="t2 b k-${role}">${word}</text></g>`;

  f.add(
    f.focus(S2, [
      f.arrow(pOk, { role: 'ok' }),
      f.pill(260, 188, 84, 28, '9/10', 'ok', { glyph: 'check' }),
      outcome(293, 236, 2, 'pass', 'ok'),
    ].join('')),
    f.focus(S1, [
      f.arrow(pBad, { role: 'bad', dash: true }),
      f.pill(251, 120, 84, 28, '2/10', 'bad', { glyph: 'cross' }),
      outcome(293, 168, 1, 'fail', 'bad'),
    ].join('')),
    f.focus(S3, [
      f.arrow(pAsk, { role: 'app', dash: true }),
      f.arrow(pOwner, { role: 'app', dash: true }),
      f.chip(446, 250, 'request', { role: 'app', center: true }).svg,
      f.chip(691, 160, 'policy PR', { role: 'app', center: true }).svg,
      f.badge(396, 262, 3, 'app'),
    ].join('')),
  );

  // terminal
  const T = { x: 24, y: 290, w: 952, h: 164 };
  const c1 = 44;
  const c2 = 624;
  f.add(
    f.rect(T.x, T.y, T.w, T.h, 'card', { r: 14 }),
    `<path d="M600 ${T.y + 16}V${T.y + T.h - 16}" class="hair"/>`,
  );
  const mono = (x, y, s, cls, maxW) => f.text(x, y, s, { cls: `t3 m ${cls}`.trim(), maxW }).replace('<text ', '<text xml:space="preserve" ');
  f.add(
    f.focus(S1, [
      f.badge(c1 + 11, 316, 1, 'bad'),
      f.text(c1 + 32, 321, 'The check fails', { cls: 't2 b' }),
      mono(c1, 346, '$ archfit check', 'b'),
      mono(c1, 365, 'orders/pay.go:4: coupling: orders -> billing/ledger is past the surface', 'k-bad', 556),
      mono(c1, 384, '  balance: 2/10 (min 7): intrusive, billing is high', 'mu'),
      mono(c1, 403, '  surface: billing/api (public)', 'mu'),
      mono(c1, 422, '  next: use the surface, or: archfit request -m "<why>"', 'k-engine'),
      mono(c1, 441, 'archfit: fail, 1 error', 'k-bad b'),
    ].join('')),
    f.focus(S2, [
      f.badge(c2 + 11, 316, 2, 'ok'),
      f.text(c2 + 32, 321, 'Use the public API', { cls: 't2 b' }),
      mono(c2, 346, '$ archfit check', 'b'),
      mono(c2, 365, 'archfit: pass', 'k-ok b'),
    ].join('')),
    f.focus(S3, [
      f.badge(c2 + 11, 396, 3, 'app'),
      f.text(c2 + 32, 401, 'Or request a boundary change', { cls: 't2 b', maxW: 300 }),
      mono(c2, 422, '$ archfit request -m "<why>"', 'b'),
      mono(c2, 441, '# an owner decides in a policy PR', 'mu', 320),
    ].join('')),
  );

  // motion
  const leg = (pts, t0, t1) => ({ pts, t0, t1 });
  const ring = (x, y, w, h, wins, role) => f.show(wins, f.rect(x - 3, y - 3, w + 6, h + 6, `ring-${role}`, { r: 12 }));
  f.add(
    f.packet([leg(pBad, 0.8, 2.6)], { role: 'bad' }),
    ring(rowX, led.y, rowW, led.h, [[2.5, 6.6]], 'bad'),
    f.packet([leg(pOk, 7.6, 9.2)], { role: 'ok' }),
    ring(rowX, api.y, rowW, api.h, [[9.1, 11.8]], 'ok'),
    f.packet([leg(pAsk, 12.8, 15.0), leg(pOwner, 15.4, 16.6)], { role: 'app' }),
    ring(own.x, own.y, own.w, own.h, [[14.9, 17.6]], 'app'),
  );
  return f;
}
