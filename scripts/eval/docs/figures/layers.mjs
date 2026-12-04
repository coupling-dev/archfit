// The six layers. The module list of each layer is in `archfit rules --graph`.

import { Fig } from './kit.mjs';

const LAYERS = [
  { name: 'cmd', owns: 'Flags, and the wiring of adapters into ports', never: 'Implements a rule, a metric, or a decision' },
  { name: 'adapter', owns: 'Git, files, tools, the fact cache, renderers', never: 'Decides a rule' },
  { name: 'application', owns: 'Use cases, stage order, ports, report projection', never: 'Imports a concrete adapter or cmd' },
  { name: 'core', owns: 'Policy meaning, relationships, rules, counts', never: 'Starts a process or imports an adapter' },
  { name: 'support', owns: 'The files and modules of one run', never: 'Decides a rule' },
  { name: 'model', owns: 'Shared contracts: facts, graph, result, report', never: 'Imports a project package' },
];

export default function layers() {
  const f = new Fig({
    file: 'architecture-layers',
    title: 'The six layers of the engine',
    desc: 'Six layers from the outside in: cmd, adapter, application, core, support, model. A layer imports only the layers below it. Each row names what the layer owns and what it must never do.',
    h: 540,
    loop: 12,
  });
  f.stage();

  const X = { rail: 46, bar: 84, barW: 880, name: 108, owns: 262, never: 636 };
  const top = (i) => 62 + i * 70;
  const mid = (i) => top(i) + 31;

  f.add(
    f.text(28, 42, 'IMPORTS', { cls: 'cap' }),
    f.text(X.name, 42, 'LAYER', { cls: 'cap' }),
    f.text(X.owns, 42, 'OWNS', { cls: 'cap' }),
    f.text(X.never + 22, 42, 'NEVER', { cls: 'cap' }),
  );

  // the rail: an import points down, toward the model
  f.add(`<path d="M${X.rail} ${mid(0) - 12}V${mid(5) + 10}" class="L-engine" marker-end="url(#${f.marker('engine')})"/>`);

  LAYERS.forEach((l, i) => {
    const model = i === 5;
    const ink = model ? 'wh' : '';
    f.add(
      f.rect(X.bar, top(i), X.barW, 62, `y${i + 1}`, { r: 12 }),
      `<circle cx="${X.rail}" cy="${mid(i)}" r="5.5" class="${model ? 'f-engine' : `y${i + 1}`}" style="stroke-width:2;stroke:var(--engine-solid)"/>`,
      f.text(X.name, mid(i) + 5, l.name, { cls: `t1 ${ink}`, maxW: 140 }),
      f.text(X.owns, mid(i) + 4.6, l.owns, { cls: `t2 ${ink}`, maxW: 350 }),
      f.icon('cross', X.never - 24, mid(i) - 9, 18, model ? 'wh' : 'bad'),
      f.text(X.never, mid(i) + 4.6, l.never, { cls: `t2 ${ink}`, maxW: X.bar + X.barW - X.never - 14 }),
    );
  });

  // legend
  const ly = 520;
  f.add(
    f.icon('check', 84, ly - 15, 18, 'ok'),
    f.text(108, ly, 'A layer imports the layers below it.', { cls: 't2 mu' }),
    f.icon('cross', 436, ly - 15, 18, 'bad'),
    f.text(460, ly, 'A layer never imports a layer above it.', { cls: 't2 mu' }),
  );

  // motion: an allowed import, then a blocked one
  const stop = top(2) - 4;
  const badge = (role, glyph, y) => `<g><circle cx="${X.rail}" cy="${y}" r="12" class="f-${role}"/>${f.glyph(glyph, X.rail, y, 15)}</g>`;
  f.add(
    f.packet([{ pts: [[X.rail, mid(1)], [X.rail, mid(3)]], t0: 0.6, t1: 3.0 }], { role: 'ok', size: 5 }),
    f.packet([{ pts: [[X.rail, mid(3)], [X.rail, stop + 8]], t0: 6.6, t1: 8.2 }], { role: 'bad', size: 5 }),
    f.show([[2.9, 5.6]], badge('ok', 'check', mid(3))),
    f.show([[8.1, 10.8]], badge('bad', 'cross', stop)),
    f.show([[0.5, 5.6]], f.text(964, ly, 'adapter imports core: allowed', { cls: 't2 b k-ok', anchor: 'end' })),
    f.show([[6.5, 10.8]], f.text(964, ly, 'core imports adapter: blocked', { cls: 't2 b k-bad', anchor: 'end' })),
  );
  return f;
}
