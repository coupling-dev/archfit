// The workflow in the README: declare, check, and the owner's path.

import { Fig } from './kit.mjs';

export default function workflow() {
  const f = new Fig({
    file: 'workflow',
    title: 'The Archfit workflow',
    desc: 'An owner declares the architecture in .archfit.yaml. Archfit checks every change. A passing change merges. A failing change gets a fix and a new check. A change that needs a new rule goes to an owner: the author asks with archfit request, the owner decides in a reviewed policy pull request, and the declared policy changes. The report and replay commands read the same policy to find existing drift.',
    h: 424,
    loop: 14,
  });
  f.stage();

  const col = [36, 374, 712];
  const W = 252;
  const row = [36, 172, 308];
  const H = 76;
  const cxs = col.map((x) => x + W / 2);
  const mids = row.map((y) => y + H / 2);

  const N = {
    detect: { c: 0, r: 0 },
    fix: { c: 1, r: 0 },
    declare: { c: 0, r: 1 },
    check: { c: 1, r: 1 },
    merge: { c: 2, r: 1 },
    decide: { c: 0, r: 2 },
    ask: { c: 1, r: 2 },
  };
  const box = (k) => ({ x: col[N[k].c], y: row[N[k].r] });

  // connectors, drawn first
  const pPass = [[col[1] + W, mids[1]], [col[2], mids[1]]];
  const pDecl = [[col[0] + W, mids[1]], [col[1], mids[1]]];
  const pFail = [[cxs[1] - 28, row[1]], [cxs[1] - 28, row[0] + H]];
  const pAgain = [[cxs[1] + 28, row[0] + H], [cxs[1] + 28, row[1]]];
  const pAsk = [[cxs[1], row[1] + H], [cxs[1], row[2]]];
  const pToOwner = [[col[1], mids[2]], [col[0] + W, mids[2]]];
  const pDecide = [[cxs[0], row[2]], [cxs[0], row[1] + H]];
  f.add(
    f.arrow(pDecl),
    f.arrow(pPass, { role: 'ok' }),
    f.arrow(pFail, { role: 'bad' }),
    f.arrow(pAgain),
    f.arrow(pAsk, { role: 'app' }),
    f.arrow(pToOwner, { role: 'app' }),
    f.arrow(pDecide, { role: 'app' }),
    f.arrow([[cxs[0], row[1]], [cxs[0], row[0] + H]], { dash: true }),
  );
  const chip = (x, y, label, role) => f.chip(x, y, label, { role, center: true }).svg;
  f.add(
    chip((col[1] + W + col[2]) / 2, mids[1] - 12, 'pass', 'ok'),
    f.text(cxs[1] - 38, 156, 'fail', { cls: 't3 b k-bad', anchor: 'end' }),
    f.text(cxs[1] + 38, 156, 'check again', { cls: 't3 mu' }),
    f.text(cxs[1] + 14, 286, 'needs an owner', { cls: 't3 b k-app' }),
    f.text(cxs[0] + 14, 156, 'same policy', { cls: 't3 fa' }),
  );

  // nodes
  const put = (k, o) => f.add(f.node(box(k).x, box(k).y, W, H, o));
  put('detect', { icon: 'funnel', title: 'Detect', sub: 'archfit report, replay', scls: 't3 mu m' });
  put('fix', { icon: 'diff', title: 'Fix', sub: 'next: use the surface' });
  put('declare', { icon: 'doc', role: 'app', title: 'Declare the policy', sub: 'modules, surface, volatility' });
  put('check', { icon: 'shield', role: 'engine', title: 'Check', sub: 'archfit check, every change' });
  put('merge', { icon: 'check', role: 'ok', title: 'Merge', sub: 'the change can land' });
  put('decide', { icon: 'key', role: 'app', title: 'Decide', sub: 'owner reviews a policy PR' });
  put('ask', { icon: 'question', role: 'app', title: 'Ask', sub: 'archfit request', scls: 't3 mu m' });

  // motion: pass, fix, then the owner's path
  const leg = (pts, t0, t1) => ({ pts, t0, t1 });
  const ringOn = (k, t, role) => f.show([[t - 0.1, t + 0.9]], f.rect(box(k).x - 4, box(k).y - 4, W + 8, H + 8, `ring-${role}`, { r: 15 }));
  f.add(
    f.packet([
      leg(pDecl, 0.4, 1.4),
      leg(pPass, 1.7, 2.7),
      leg(pFail, 4.4, 5.2),
      leg(pAgain, 5.6, 6.4),
      leg(pAsk, 7.4, 8.2),
      leg(pToOwner, 8.5, 9.4),
      leg(pDecide, 9.7, 10.5),
      leg(pDecl, 10.8, 11.8),
    ]),
    ringOn('check', 1.3, 'engine'),
    ringOn('merge', 2.6, 'ok'),
    ringOn('fix', 5.1, 'engine'),
    ringOn('check', 6.3, 'engine'),
    ringOn('ask', 8.1, 'app'),
    ringOn('decide', 9.3, 'app'),
    ringOn('declare', 10.4, 'app'),
    ringOn('check', 11.7, 'engine'),
  );
  return f;
}
