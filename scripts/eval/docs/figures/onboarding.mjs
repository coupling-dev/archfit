// The figure for a new user of the open beta: what a policy file means. The
// policy in it loads with `archfit rules`.

import { Fig } from './kit.mjs';

const pre = (s) => s.replace('<text ', '<text xml:space="preserve" ');

// ------------------------------------------------------------ policy + map
function policyLabelled() {
  const f = new Fig({
    file: 'examples-policy',
    title: 'A policy file, and the module map it declares',
    desc: 'A short .archfit.yaml on the left and the module map it declares on the right. The policy has version 1, one owner, gate advisory, and three modules: httpapi, orders, and billing. The map shows httpapi using orders, and orders using billing/api, which billing lists as public. billing/ledger is inside billing, so other modules may not use it. Six numbered keys explain the effect of owners, gate, paths, depends_on, public, and volatility.',
    h: 574,
  });
  f.stage();
  f.add(
    f.text(40, 40, 'THE POLICY: .archfit.yaml', { cls: 'cap' }),
    f.text(488, 40, 'THE MODULE MAP IT DECLARES', { cls: 'cap' }),
  );

  // left: the file
  const LX = 24;
  const LY = 56;
  const LW = 424;
  const lh = 22;
  const yaml = [
    ['version: 1'],
    ['owners: [your-login]', 1],
    ['gate: advisory', 2],
    ['modules:'],
    ['  httpapi:'],
    ['    paths: [httpapi/**]', 3],
    ['    depends_on: [orders]', 4],
    ['  orders:'],
    ['    paths: [orders/**]'],
    ['    depends_on: [billing]'],
    ['  billing:'],
    ['    paths: [billing/**]'],
    ['    public: [billing/api]', 5],
    ['    volatility: high', 6],
  ];
  const LH = yaml.length * lh + 28;
  f.add(f.rect(LX, LY, LW, LH, 'card', { r: 14 }));
  yaml.forEach(([s, n], i) => {
    const y = LY + 30 + i * lh;
    const key = s.match(/^(\s*)([a-z_]+:)(.*)$/);
    f.add(pre(f.rich(LX + 20, y, [['k-engine b', `${key[1]}${key[2]}`], ['', key[3]]], { cls: 't2 m', maxW: LW - 70 })));
    if (n) f.add(f.badge(LX + LW - 28, y - 4.5, n, 'engine'));
  });
  const ny = LY + LH + 16;
  f.add(
    f.node(LX, ny, LW, 56, { icon: 'terminal', role: 'engine', title: 'archfit rules orders/orders.go', sub: 'shows what the policy means for one file', mono: true }),
  );

  // right: the map
  const PX = 464;
  const PY = 56;
  const PW = 512;
  f.add(f.rect(PX, PY, PW, 232, 'card', { r: 14 }));
  const B = { x: 768, y: 72, w: 192, h: 200 };
  const rowX = B.x + 12;
  const rowW = B.w - 24;
  const api = { y: B.y + 76, h: 54 };
  const led = { y: B.y + 138, h: 54 };
  const O = { x: 624, w: 104, h: 64 };
  O.y = api.y + api.h / 2 - O.h / 2;
  const H = { x: 480, w: 104, h: 64, y: O.y };

  const vol = f.chip(0, 0, 'volatility: high', { role: 'warn', mono: true });
  f.add(
    f.rect(H.x, H.y, H.w, H.h, 'card'),
    f.text(H.x + 14, H.y + 28, 'httpapi', { cls: 't1 m', maxW: H.w - 20 }),
    f.text(H.x + 14, H.y + 49, 'httpapi/**', { cls: 't2 m mu', maxW: H.w - 20 }),
    f.badge(H.x + H.w - 2, H.y + 2, 3, 'engine'),
    f.rect(O.x, O.y, O.w, O.h, 'card'),
    f.text(O.x + 14, O.y + 28, 'orders', { cls: 't1 m', maxW: O.w - 20 }),
    f.text(O.x + 14, O.y + 49, 'orders/**', { cls: 't2 m mu', maxW: O.w - 20 }),
    f.rect(B.x, B.y, B.w, B.h, 'card', { r: 14 }),
    f.text(B.x + 16, B.y + 30, 'billing', { cls: 't1 m' }),
    f.text(B.x + B.w - 16, B.y + 30, 'billing/**', { cls: 't2 m mu', anchor: 'end', maxW: 100 }),
    `<g transform="translate(${B.x + 16} ${B.y + 42})">${vol.svg}</g>`,
    f.badge(B.x + 16 + vol.w + 18, B.y + 54, 6, 'engine'),
    f.rect(rowX, api.y, rowW, api.h, 's-engine', { r: 10 }),
    f.text(rowX + 14, api.y + 22, 'billing/api', { cls: 't2 b m' }),
    f.text(rowX + 14, api.y + 42, 'public: others may use', { cls: 't2 k-engine', maxW: rowW - 24 }),
    f.badge(rowX + rowW - 2, api.y + 2, 5, 'engine'),
    f.rect(rowX, led.y, rowW, led.h, 'card dash', { r: 10 }),
    f.text(rowX + 14, led.y + 22, 'billing/ledger', { cls: 't2 b m' }),
    f.text(rowX + 14, led.y + 42, 'inside: not public', { cls: 't2 mu', maxW: rowW - 24 }),
    // allowed use, and a use past the surface
    f.arrow([[H.x + H.w, H.y + H.h / 2], [O.x - 2, O.y + O.h / 2]], { role: 'ok' }),
    f.badge((H.x + H.w + O.x) / 2, O.y + O.h / 2 + 18, 4, 'engine'),
    f.arrow([[O.x + O.w, O.y + O.h / 2], [rowX - 2, api.y + api.h / 2]], { role: 'ok' }),
    f.arrow([[O.x + O.w, O.y + O.h - 12], [O.x + O.w + 20, O.y + O.h - 12], [O.x + O.w + 20, led.y + led.h / 2], [rowX - 2, led.y + led.h / 2]], { role: 'bad', dash: true }),
  );

  // legend
  const GY = 304;
  f.add(f.rect(PX, GY, PW, 246, 'card', { r: 14 }));
  const keys = [
    ['owners', 'who decides a change to the policy'],
    ['gate', 'advisory reports; required blocks a merge'],
    ['paths', 'which files belong to the module'],
    ['depends_on', 'which modules this one may use'],
    ['public', 'what other modules may use'],
    ['volatility', 'how often the module changes'],
  ];
  keys.forEach(([k, effect], i) => {
    const y = GY + 30 + i * 33;
    f.add(
      f.badge(PX + 28, y - 4.5, i + 1, 'engine'),
      f.text(PX + 50, y, k, { cls: 't2 b m k-engine' }),
      f.text(PX + 164, y, effect, { cls: 't2', maxW: PW - 180 }),
    );
  });
  f.add(f.text(PX + 28, GY + 246 - 12, 'Green arrow: allowed. Dashed red arrow: past the surface.', { cls: 't3 fa', maxW: PW - 40 }));
  return f;
}

export default [policyLabelled];
