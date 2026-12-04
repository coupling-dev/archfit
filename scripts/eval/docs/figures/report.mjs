// How `archfit report` measures the repository: seven stages in order, plus
// the repository state that cmd adds before rendering.

import { Fig, wrap } from './kit.mjs';

const STAGES = [
  { name: 'Prepare', level: 2, layer: 'adapter', text: 'config warnings, before any evidence is read' },
  { name: 'Acquire', level: 2, layer: 'adapter', text: 'reads the tree, runs the tools, finds the owners' },
  { name: 'Classify', level: 4, layer: 'core', text: 'relationships, from the graph and the policy' },
  { name: 'Assess', level: 4, layer: 'core', text: 'dimension states, measures, and advisories' },
  { name: 'Score', level: 4, layer: 'core', text: 'a score that never sets a status' },
  { name: 'Project', level: 3, layer: 'application', text: 'results mapped to the report contract' },
  { name: 'Render', level: 2, layer: 'adapter', text: 'text or JSON, from the finished contract' },
];

export default function report() {
  const f = new Fig({
    file: 'architecture-report',
    title: 'How archfit report measures the repository',
    desc: 'Seven stages run in order: prepare, acquire, classify, assess, score, project, and render. Adapters do prepare, acquire, and render. Core does classify, assess, and score. The application does project and runs the stages in order. A branch reads the same cached head facts as the check, applies the check rules to the head, and cmd adds the repository state before render.',
    h: 446,
    loop: 13,
  });
  f.stage();

  const xs = STAGES.map((_, i) => 96 + (808 / 6) * i);
  const Y = 196;

  // the line
  f.add(`<path d="M${xs[0]} ${Y}H${xs[6]}" class="hair" style="stroke-width:8;stroke-linecap:round"/>`);

  // the branch
  const branch = [[xs[1], Y + 18], [xs[1], 306], [xs[6], 306], [xs[6], Y + 20]];
  f.add(
    f.arrow(branch, { r: 12 }),
    f.text(xs[1] + 30, 296, 'reads the same cached head facts as check', { cls: 't3 fa' }),
  );
  const rs = { x: xs[4], y: 306 };
  f.add(
    `<circle cx="${rs.x}" cy="${rs.y}" r="14" class="y3"/>`,
    f.text(rs.x, rs.y + 4.4, 'R', { cls: 't3 b', anchor: 'middle' }),
    f.text(rs.x, rs.y + 38, 'Repository state', { cls: 't2 b', anchor: 'middle' }),
    f.text(rs.x, rs.y + 56, 'the check rules, on the head facts', { cls: 't3 mu', anchor: 'middle' }),
  );
  const cmd = f.layerTag(xs[6], 246, 'cmd', 1, { center: true });
  f.add(cmd.svg, f.text(xs[6] - cmd.w / 2 - 8, 261, 'adds the state', { cls: 't3 mu', anchor: 'end' }));

  // stations
  STAGES.forEach((s, i) => {
    const x = xs[i];
    const tag = f.layerTag(x, 74, s.layer, s.level, { center: true });
    const body = wrap(s.text, 122, 't3');
    if (body.length > 3) throw new Error(`report: "${s.name}" text is too long`);
    f.add(
      f.text(x, 62, s.name, { cls: 't1', anchor: 'middle' }),
      tag.svg,
      f.lines(x, 124, body, { cls: 't3 mu', anchor: 'middle', lh: 16 }),
      `<circle cx="${x}" cy="${Y}" r="17" class="y${s.level}"/>`,
      f.text(x, Y + 4.6, String(i + 1), { cls: 't2 b', anchor: 'middle' }),
    );
  });

  // legend
  let lx = 28;
  const ly = 408;
  f.add(f.text(lx, ly + 15, 'LAYER OF THE STAGE', { cls: 'cap' }));
  lx += 152;
  for (const [label, level] of [['adapter', 2], ['application', 3], ['core', 4], ['cmd', 1]]) {
    const t = f.layerTag(lx, ly, label, level);
    f.add(t.svg);
    lx += t.w + 10;
  }

  // motion: one run, left to right, then the branch
  const speed = 135;
  const t0 = 0.5;
  const at = (i) => t0 + (xs[i] - xs[0]) / speed;
  f.add(f.packet([{ pts: [[xs[0], Y], [xs[6], Y]], t0, speed }]));
  STAGES.forEach((_, i) => f.add(f.show([[at(i) - 0.15, at(i) + 0.7]], `<circle cx="${xs[i]}" cy="${Y}" r="23" class="ring-engine"/>`)));
  const tb = at(6) + 1.2;
  f.add(f.packet([{ pts: branch, t0: tb, speed: 200, r: 12 }]));
  f.add(f.show([[tb + (rs.x - xs[1] + 84) / 200 - 0.2, tb + (rs.x - xs[1] + 84) / 200 + 0.8]], `<circle cx="${rs.x}" cy="${rs.y}" r="21" class="ring-engine"/>`));
  return f;
}
