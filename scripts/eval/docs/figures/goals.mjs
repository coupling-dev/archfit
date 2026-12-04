// The eight design goals, one card each.

import { Fig, wrap } from './kit.mjs';

const GOALS = [
  { icon: 'question', role: 'warn', title: 'Unknown is not pass', body: 'A fact the check needs and cannot read gives unknown, with a next step.' },
  { icon: 'diff', role: 'engine', title: 'Judge the change, not the repository', body: 'Only an added error fails. Older errors show in the report.' },
  { icon: 'lock', role: 'app', title: 'Owners hold the policy', body: 'The policy on the target branch judges. A different local policy gives unknown.' },
  { icon: 'equal', role: 'engine', title: 'Same input, same result', body: 'The tree, the policy, the engine version, and the date decide the result.' },
  { icon: 'folder', role: 'engine', title: 'The working tree stays untouched', body: 'The engine reads git objects in a temporary directory.' },
  { icon: 'cube', role: 'engine', title: 'Rules do not depend on tools', body: 'Core packages start no process. Extractors give neutral facts.' },
  { icon: 'funnel', role: 'engine', title: 'One judgment everywhere', body: 'can, the hooks, check, replay, and report share one rule code.' },
  { icon: 'next', role: 'engine', title: 'Every error names the next step', body: 'Each error has a why line and a next line.' },
];

export default function goals() {
  const f = new Fig({
    file: 'architecture-goals',
    title: 'Eight design goals',
    desc: 'Eight goals decide the structure of the engine. Unknown is not pass. Judge the change, not the repository. Owners hold the policy. The same input gives the same result. The working tree stays untouched. Rules do not depend on tools. One judgment serves every entry point. Every error says what to do.',
    h: 420,
  });
  f.stage();
  const w = 224;
  const h = 176;
  GOALS.forEach((g, i) => {
    const x = 28 + (i % 4) * (w + 16);
    const y = 28 + Math.floor(i / 4) * (h + 16);
    const title = wrap(g.title, w - 36, 't1');
    const body = wrap(g.body, w - 36, 't3');
    if (title.length > 2 || body.length > 4) throw new Error(`goals: card ${i + 1} text is too long`);
    f.add(
      f.rect(x, y, w, h, 'card'),
      f.rect(x + 18, y + 18, 40, 40, `s-${g.role}`, { r: 11 }),
      f.icon(g.icon, x + 28, y + 28, 20, g.role),
      f.lines(x + 18, y + 84, title, { cls: 't1', lh: 19 }),
      f.lines(x + 18, y + 84 + (title.length - 1) * 19 + 22, body, { cls: 't3 mu', lh: 16.5 }),
    );
  });
  return f;
}
