// The strictness rule as a path: two checks and three questions.
// This module imports only the kit.

import { Fig } from './kit.mjs';

export default function couplingPath() {
  const f = new Fig({
    file: 'coupling-path',
    title: 'How a new dependency passes or fails',
    desc: 'A new dependency from orders to billing/ledger meets two checks. The rule check asks if the policy allows orders to depend on billing. If it does not, the check fails, even with a balance of 9 out of 10. The balance check asks if the use goes through the declared surface of billing. If it does, the check passes: the balance is 9 for the public part and 7 or 8 for the model part. If it does not, the check asks if billing is declared low volatility. If it is, the check passes with balance 8. If it is not, the check fails: the balance is 2 for high volatility and 5 for medium. Undeclared volatility counts as high. Lowering it is a policy change for an owner.',
    h: 436,
  });
  f.stage();
  const QX = 300;
  const QW = 260;
  const RX = 600;
  const RW = 368;
  const q = (y, l1, l2) => [
    f.rect(QX, y, QW, 54, 's-engine', { r: 10 }),
    f.text(QX + 18, y + 22, l1, { cls: 't2 b', maxW: QW - 30 }),
    f.text(QX + 18, y + 41, l2, { cls: 't2 b', maxW: QW - 30 }),
  ];
  const r = (y, h, role, head, sub) => [
    f.rect(RX, y, RW, h, `s-${role}`, { r: 10 }),
    f.text(RX + 18, y + 22, head, { cls: `t2 b k-${role}`, maxW: RW - 30 }),
    f.text(RX + 18, y + 42, sub, { cls: 't3', maxW: RW - 30 }),
  ];
  const lab = (x, y, t) => f.text(x, y, t, { cls: 't3 mu' });
  f.add(
    f.text(32, 36, 'A NEW DEPENDENCY ACROSS A MODULE BOUNDARY', { cls: 'cap' }),
    f.rect(QX, 52, QW, 50, 'card', { r: 25 }),
    f.text(QX + 22, 74, 'New dependency', { cls: 't2 b' }),
    f.text(QX + 22, 92, 'orders → billing/ledger', { cls: 't3 m' }),
    // left labels
    f.text(32, 148, 'RULE CHECK', { cls: 't3 b k-engine' }),
    f.text(32, 166, 'depends_on, layers, cycles', { cls: 't3 mu' }),
    f.text(32, 248, 'BALANCE CHECK', { cls: 't3 b k-engine' }),
    f.text(32, 266, 'how much knowledge crosses', { cls: 't3 mu' }),
    f.text(32, 338, 'BALANCE CHECK', { cls: 't3 b k-engine' }),
    f.text(32, 356, 'how fast the target changes', { cls: 't3 mu' }),
    // question 1
    f.arrow([[QX + QW / 2, 104], [QX + QW / 2, 126]]),
    q(128, 'Does the policy allow', 'orders → billing?'),
    f.arrow([[QX + QW + 2, 155], [RX - 2, 155]]), lab(QX + QW + 12, 148, 'no'),
    r(128, 54, 'bad', 'fail: not an allowed dependency', 'even with balance 9/10 · next: ask an owner'),
    // question 2
    f.arrow([[QX + QW / 2, 184], [QX + QW / 2, 218]]), lab(QX + QW / 2 + 8, 206, 'yes'),
    q(220, "Does it go through billing's", 'declared surface?'),
    f.arrow([[QX + QW + 2, 247], [RX - 2, 247]]), lab(QX + QW + 8, 240, 'yes'),
    r(220, 54, 'ok', 'pass: balance 9 (public) or 7–8 (model)', 'the surface is the part others may use'),
    // question 3
    f.arrow([[QX + QW / 2, 276], [QX + QW / 2, 308]]), lab(QX + QW / 2 + 8, 297, 'no'),
    q(310, 'Is billing declared', 'low volatility?'),
    f.arrow([[QX + QW + 2, 337], [RX - 2, 337]]), lab(QX + QW + 8, 330, 'yes'),
    r(310, 54, 'ok', 'pass: balance 8', 'a stable module may be reached into'),
    f.arrow([[QX + QW / 2, 366], [QX + QW / 2, 395], [RX - 2, 395]]), lab(QX + QW / 2 + 10, 389, 'no'),
    r(372, 52, 'bad', 'fail: balance 2 (high) or 5 (medium)', 'next: use the surface, or ask an owner'),
    f.text(32, 404, 'Undeclared volatility counts as high.', { cls: 't3 mu' }),
    f.text(32, 421, 'Lowering it is a policy change for an owner.', { cls: 't3 mu' }),
  );
  return f;
}
