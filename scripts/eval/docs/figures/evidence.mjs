// Evidence status: how state.Promote turns the facts of a dimension into
// measured, partial, or unmeasured. Status describes completeness, not quality.

import { Fig, wrap } from './kit.mjs';

const ROWS = [
  { dots: ['obs', 'obs', 'obs', 'obs', 'na', 'obs'], status: 'measured', role: 'ok', rule: 'Every required fact is observed, or proved not applicable.' },
  { dots: ['obs', 'obs', 'miss', 'obs', 'miss', 'obs'], status: 'partial', role: 'warn', rule: 'At least one required fact is observed, and another is missing.' },
  { dots: ['miss', 'miss', 'miss', 'miss', 'miss', 'miss'], status: 'unmeasured', role: 'mute', rule: 'No required fact is observed.' },
];

const PRINCIPLES = [
  { icon: 'question', role: 'warn', title: 'Missing is not zero', body: 'A missing row, an absent tool, or a failed producer gives no zero.' },
  { icon: 'check', role: 'ok', title: 'Zero needs a full count', body: 'A producer reports zero only after it counts the whole denominator.' },
  { icon: 'gear', role: 'engine', title: 'Only a probe proves not applicable', body: 'A policy opt-out does not.' },
  { icon: 'shield', role: 'app', title: 'An exception proves nothing', body: 'It hides an error. It does not complete the evidence.' },
];

export default function evidence() {
  const f = new Fig({
    file: 'architecture-evidence',
    title: 'How the engine promotes facts to an evidence status',
    desc: 'Each report dimension has required facts. A fact is observed, proved not applicable, or missing. state.Promote gives the status. Measured: every required fact is observed or proved not applicable. Partial: at least one required fact is observed and another is missing. Unmeasured: no required fact is observed. Missing evidence is not zero. A producer reports zero only after a full count. Only a probe proves a fact not applicable. An exception does not prove complete evidence.',
    h: 540,
    loop: 11,
  });
  f.stage();

  const rowY = [66, 160, 254];
  const RH = 84;
  const dx = (k) => 62 + 44 * k;
  const bar = { x: 364, w: 112, y: 58, h: 288 };

  f.add(
    f.text(44, 50, 'REQUIRED FACTS OF ONE DIMENSION', { cls: 'cap' }),
    f.text(524, 50, 'STATUS', { cls: 'cap' }),
    f.text(692, 50, 'RULE', { cls: 'cap' }),
  );

  const dot = (kind, cx, cy) => {
    if (kind === 'obs') return `<g><circle cx="${cx}" cy="${cy}" r="13" class="f-ok"/>${f.glyph('check', cx, cy, 15)}</g>`;
    if (kind === 'na') return `<g><circle cx="${cx}" cy="${cy}" r="12" class="ring-ok" style="fill:var(--card)"/><path d="M${cx - 5} ${cy}H${cx + 5}" class="mk-ok"/></g>`;
    return `<circle cx="${cx}" cy="${cy}" r="12" class="l-n dash"/>`;
  };

  // rows
  ROWS.forEach((r, i) => f.add(f.rect(28, rowY[i], 944, RH, 'card')));
  f.add(
    f.rect(bar.x, bar.y, bar.w, bar.h, 's-engine', { r: 14 }),
    f.icon('funnel', bar.x + bar.w / 2 - 11, bar.y + 90, 22, 'engine'),
    f.text(bar.x + bar.w / 2, bar.y + 140, 'state.', { cls: 't3 b m k-engine', anchor: 'middle' }),
    f.text(bar.x + bar.w / 2, bar.y + 156, 'Promote', { cls: 't3 b m k-engine', anchor: 'middle' }),
  );
  ROWS.forEach((r, i) => {
    const cy = rowY[i] + RH / 2;
    const T = 0.4 + 3.2 * i;
    f.add(f.arrow([[dx(5) + 24, cy], [bar.x, cy]]), f.arrow([[bar.x + bar.w, cy], [524, cy]]));
    r.dots.forEach((kind, k) => f.add(f.focus([[T + 0.25 * k, 10.4]], dot(kind, dx(k), cy), { lo: 0.1, fade: 0.2 })));
    const rule = wrap(r.rule, 262, 't3');
    f.add(
      f.focus([[T + 1.8, 10.4]], f.pill(524, cy - 17, 140, 34, r.status, r.role) + f.lines(692, cy - 4 - (rule.length - 1) * 8, rule, { cls: 't3 mu', lh: 16.5 }), { lo: 0.1, fade: 0.3 }),
    );
  });

  // legend
  const ly = 372;
  f.add(
    dot('obs', 62, ly), f.text(84, ly + 4.4, 'observed', { cls: 't3 mu' }),
    dot('na', 190, ly), f.text(212, ly + 4.4, 'proved not applicable', { cls: 't3 mu' }),
    dot('miss', 400, ly), f.text(422, ly + 4.4, 'missing', { cls: 't3 mu' }),
    f.text(972, ly + 4.4, 'A fact outside the claim does not count.', { cls: 't3 fa', anchor: 'end' }),
  );

  // principles
  PRINCIPLES.forEach((p, i) => {
    const x = 28 + 240 * i;
    const y = 408;
    const title = wrap(p.title, 150, 't2 b');
    const body = wrap(p.body, 188, 't3');
    if (title.length > 2 || body.length > 3) throw new Error(`evidence: card ${i + 1} text is too long`);
    f.add(
      f.rect(x, y, 224, 112, 'card'),
      f.rect(x + 14, y + 14, 32, 32, `s-${p.role}`, { r: 9 }),
      f.icon(p.icon, x + 20, y + 20, 20, p.role),
      f.lines(x + 58, y + 28, title, { cls: 't2 b', lh: 16 }),
      f.lines(x + 14, y + 62 + (title.length - 1) * 4, body, { cls: 't3 mu', lh: 16 }),
    );
  });
  return f;
}
