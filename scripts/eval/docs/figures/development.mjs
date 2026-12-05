// The release order of the four parts (docs/development.md "Release order").

import { Fig } from './kit.mjs';

const STEPS = [
  { name: 'Engine', repo: 'coupling-dev/archfit', role: 'engine', icon: 'cube',
    title: [['', 'Push the annotated tag '], ['m', 'vX.Y.Z']],
    sub: ['The workflow publishes binaries, SHA256SUMS,', 'image-identity.json, image tags, the GitHub', 'release, and the Homebrew formula.'],
    check: ['Binaries, image digests, and', 'the formula match the tag.'] },
  { name: 'Action', repo: 'coupling-dev/archfit-action', role: 'engine', icon: 'pr',
    title: [['', 'Merge the pin pull request']],
    sub: ['The pin holds the platform image digests', 'and the fixtures. Squash-merge, then tag', 'that commit.'],
    check: ['The tag points at the', 'pin commit.'] },
  { name: 'App', repo: 'coupling-dev/archfit-app', role: 'app', icon: 'shield',
    title: [['', 'Merge the manifest pull request']],
    sub: [['', 'It lists '], ['m', 'images'], ['', ' and '], ['m', 'action_commits'], ['', '. Run Deploy with '], ['m', 'mode=release'], ['', ','], ['', ' then tag '], ['m', 'run_commit'], ['', '.']],
    check: [[['m', 'release.json'], ['', ' has the status']], [['m', 'released'], ['', '.']]] },
  { name: 'Consumers', repo: 'coupling-dev/archfit', role: 'n', icon: 'repo',
    title: [['', 'Move the pins']],
    sub: ['Move the Action ref and the doc pins.'],
    check: [[['m', 'archfit/gate'], ['', ' passes on the']], [['', 'pull request.']]] },
];

export default function developmentRelease() {
  const f = new Fig({
    file: 'development-release',
    title: 'Release order of the four parts',
    desc: 'Four steps in order, each in its own repository. Step 1, engine: push the annotated tag. The check is that the binaries, image digests, and formula match the tag. Step 2, Action: merge the pin pull request and tag the commit. The check is that the tag points at the pin commit. Step 3, App: merge the manifest pull request, deploy, and tag run_commit. The check is that release.json has the status released. Step 4, consumers: move the pins. The check is that archfit/gate passes. Each step waits for the check of the step before. Pin platform digests, never index_digest.',
    h: 548,
    loop: 18,
  });
  f.stage();

  const H = 94;
  const GAP = 22;
  const top = (i) => 20 + (H + GAP) * i;
  const A = { x: 302, w: 368 };
  const C = { x: 700, w: 260 };

  const act = (i) => ({ x: A.x, y: top(i), mid: top(i) + H / 2 });
  const pAC = (i) => [[A.x + A.w, top(i) + H / 2], [C.x, top(i) + H / 2]];
  const pNext = (i) => [[C.x + C.w / 2, top(i) + H], [C.x + C.w / 2, top(i) + H + GAP / 2], [A.x + A.w / 2, top(i) + H + GAP / 2], [A.x + A.w / 2, top(i + 1)]];

  STEPS.forEach((s, i) => {
    const y = top(i);
    f.add(
      f.rect(28, y, 944, H, 'card', { r: 14 }),
      `<path d="M284 ${y + 12}V${y + H - 12}" class="hair"/>`,
      f.badge(50, y + H / 2, i + 1, s.role === 'n' ? 'engine' : s.role),
      f.text(72, y + H / 2 - 2, s.name, { cls: 't1', maxW: 190 }),
      f.text(72, y + H / 2 + 16, s.repo, { cls: 't3 mu m', maxW: 206 }),
      f.rect(A.x, y + 10, A.w, H - 20, s.role === 'n' ? 'well' : `s-${s.role}`, { r: 10 }),
      f.rich(A.x + 14, y + 29, s.title, { cls: 't2 b', maxW: A.w - 28 }),
      !Array.isArray(s.sub[0]) && f.lines(A.x + 14, y + 47, s.sub, { cls: 't3 mu', lh: 15, maxW: A.w - 28 }),
      f.arrow(pAC(i)),
      f.rect(C.x, y + 10, C.w, H - 20, 's-ok', { r: 10 }),
      f.text(C.x + 14, y + 29, 'CHECK', { cls: 'cap k-ok' }),
      f.icon('check', C.x + C.w - 34, y + 17, 20, 'ok'),
    );
    const c = s.check.map((l) => (typeof l === 'string' ? [['', l]] : l));
    c.forEach((parts, k) => f.add(f.rich(C.x + 14, y + 48 + k * 16, parts, { cls: 't3 k-ok', maxW: C.w - 28 })));
  });

  // The App step has a rich sub text: two short lines.
  const appY = top(2);
  f.add(
    f.rich(A.x + 14, appY + 47, STEPS[2].sub.slice(0, 5), { cls: 't3 mu', maxW: A.w - 28 }),
    f.rich(A.x + 14, appY + 62, STEPS[2].sub.slice(5), { cls: 't3 mu', maxW: A.w - 28 }),
  );

  // waits
  for (let i = 0; i < 3; i++) f.add(f.arrow(pNext(i), { role: 'ok', r: 8 }));

  // motion: a packet runs action, check, next action
  const legs = [];
  const T = 4.4;
  STEPS.forEach((_, i) => {
    legs.push({ pts: pAC(i), t0: 0.3 + T * i, t1: 1.5 + T * i });
    if (i < 3) legs.push({ pts: pNext(i), t0: 2.6 + T * i, t1: 3.9 + T * i, r: 8 });
  });
  f.add(f.packet(legs, { role: 'engine', size: 5 }));
  STEPS.forEach((_, i) => {
    f.add(
      f.show([[0.2 + T * i, 1.4 + T * i]], f.rect(A.x - 4, top(i) + 6, A.w + 8, H - 12, 'ring-engine', { r: 13 })),
      f.show([[1.5 + T * i, 2.8 + T * i]], f.rect(C.x - 4, top(i) + 6, C.w + 8, H - 12, 'ring-ok', { r: 13 })),
    );
  });

  const ny = top(3) + H + 22;
  f.add(
    f.rect(28, ny, 944, 36, 's-warn', { r: 10 }),
    f.icon('warn', 42, ny + 8, 20, 'warn'),
    f.rich(74, ny + 23, [['b', 'Pin the two platform digests of '], ['m b', 'image-identity.json'], ['b', '. Never pin '], ['m b', 'index_digest'], ['b', '.']], { cls: 't2 k-warn', maxW: 880 }),
  );
  return f;
}
