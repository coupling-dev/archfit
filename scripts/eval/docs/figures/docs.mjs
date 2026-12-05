// Where to start in the documentation: three readers and their page paths.
// Facts: docs/README.md.

import { Fig } from './kit.mjs';

const READERS = [
  { icon: 'terminal', role: 'engine', name: 'Use Archfit', who: 'Developer or coding agent', pages: [['User guide', 'try it, check a change'], ['Commands', 'flags, exit codes, output']] },
  { icon: 'key', role: 'app', name: 'Own the policy', who: 'Owner', pages: [['Configuration', 'write .archfit.yaml'], ['Examples', 'start from a full policy'], ['Coupling model', 'how a dependency scores']] },
  { icon: 'gear', role: 'n', name: 'Change the engine', who: 'Contributor', pages: [['Contributing', 'send a change'], ['Architecture', 'modules and evidence rules'], ['Development', 'build, test, release']] },
];

export default function docsMap() {
  const f = new Fig({
    file: 'docs-map',
    title: 'Where to start in the Archfit documentation',
    desc: 'Three readers each follow a path through the pages. A developer or coding agent who uses Archfit reads the User guide, then Commands. An owner who writes the policy reads Configuration, then Examples, then the Coupling model. A contributor who changes the engine reads Contributing, then Architecture, then Development. All three readers use the Languages page for tools and trust limits, and the Glossary for the terms. The GitHub side has its own guides: the Action workflow and the App user guide.',
    h: 404,
  });
  f.stage();

  const W = 296;
  const xs = [28, 352, 676];
  const top = 28;
  const ROW = 44;
  const GAP = 14;
  const first = top + 78;
  READERS.forEach((r, c) => {
    const x = xs[c];
    const bottom = first + 3 * ROW + 2 * GAP + 14;
    f.add(
      f.rect(x, top, W, bottom - top, 'card', { r: 14 }),
      f.rect(x + 14, top + 14, 44, 44, r.role === 'n' ? 'well' : `s-${r.role}`, { r: 11 }),
      f.icon(r.icon, x + 26, top + 26, 20, r.role),
      f.text(x + 70, top + 33, r.name, { cls: 't1', maxW: W - 84 }),
      f.text(x + 70, top + 51, r.who, { cls: 't3 mu', maxW: W - 84 }),
    );
    r.pages.forEach(([name, sub], k) => {
      const y = first + k * (ROW + GAP);
      if (k > 0) f.add(f.arrow([[x + W / 2, y - GAP], [x + W / 2, y]], { r: 4 }));
      f.add(
        f.rect(x + 14, y, W - 28, ROW, 'well', { r: 10 }),
        f.badge(x + 14 + 20, y + ROW / 2, k + 1, r.role === 'n' ? 'engine' : r.role),
        f.text(x + 14 + 40, y + 19, name, { cls: 't2 b', maxW: W - 90 }),
        f.text(x + 14 + 40, y + 35, sub, { cls: 't3 mu', maxW: W - 90 }),
      );
    });
    f.add(f.arrow([[x + W / 2, bottom], [x + W / 2, 296]], { dash: true, r: 4, head: false }));
  });

  f.add(
    f.rect(28, 296, 944, 52, 'card', { r: 14 }),
    f.icon('doc', 46, 310, 24, 'n'),
    f.rich(86, 318, [['b', 'Languages'], ['mu', '  for all three readers']], { cls: 't2', maxW: 400 }),
    f.text(86, 336, 'The tools of each language, and the trust limits.', { cls: 't3 mu', maxW: 420 }),
    `<path d="M560 306V338" class="hair"/>`,
    f.icon('equal', 580, 310, 24, 'n'),
    f.rich(620, 318, [['b', 'Glossary'], ['mu', '  for all three readers']], { cls: 't2', maxW: 340 }),
    f.text(620, 336, 'One name for each concept, and its book term.', { cls: 't3 mu', maxW: 340 }),
    f.text(28, 376, 'The GitHub side has its own guides: the Action workflow and the App user guide.', { cls: 't3 fa' }),
  );
  return f;
}
