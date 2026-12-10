// How the check reads each language, and which tools can run repository code.
// Facts: docs/languages.md, internal/extract/registry (CheckFacts, CheckTools,
// ReportTools) and internal/evidence/acquisition/checkfacts.

import { Fig } from './kit.mjs';

const SAFE = [
  { name: 'Go parser', sub: 'reads Go files; never runs the Go toolchain', both: true },
  { name: 'ast-grep', mono: true, sub: 'reads TypeScript, JavaScript, Python, and literals', both: true },
  { name: 'Built-in resolvers', sub: 'TypeScript and Python imports, tsconfig paths', both: true },
  { name: 'cargo metadata --no-deps', mono: true, sub: 'reads Cargo.toml; no build, no resolution', both: true },
];

const RUNS = [
  { name: 'MSBuild evaluation', sub: 'runs Directory.Build.props and imported targets', both: true },
  { name: 'cargo-modules', mono: true, sub: 'builds the crate and runs its build scripts' },
  { name: 'go/packages', mono: true, sub: 'runs the Go toolchain and cgo' },
  { name: 'Roslyn helper', sub: 'design-time build writes files under obj/' },
];

export function languagesTrust() {
  const f = new Fig({
    file: 'languages-trust',
    title: 'Which tools can run code from the repository',
    desc: 'Two groups of tools. Four tools only read files: the Go parser, ast-grep, the built-in resolvers, and cargo metadata with no dependencies. Archfit check and archfit report use all four. Four tools can run code from the repository: MSBuild evaluation, cargo-modules, the typed Go loader go/packages, and the Roslyn helper. The check uses only MSBuild evaluation, for C# projects. The report can add the other three. Run Archfit on untrusted code only in an isolated environment, without credentials.',
    h: 490,
  });
  f.stage();

  const P = [{ x: 28, role: 'ok', icon: 'shield', cap: 'ONLY READ FILES', rows: SAFE }, { x: 508, role: 'warn', icon: 'warn', cap: 'CAN RUN CODE FROM THE REPOSITORY', rows: RUNS }];
  const W = 464;
  P.forEach((p) => {
    f.add(
      f.rect(p.x, 24, W, 346, 'card', { r: 14 }),
      f.rect(p.x + 12, 36, W - 24, 38, `s-${p.role}`, { r: 10 }),
      f.icon(p.icon, p.x + 22, 45, 20, p.role),
      f.text(p.x + 52, 59, p.cap, { cls: 'cap k-' + p.role }),
    );
    p.rows.forEach((r, i) => {
      const y = 88 + 68 * i;
      const chip = f.chip(0, 0, r.both ? 'check + report' : 'report only', {});
      const cx = p.x + W - 24 - chip.w;
      f.add(
        f.rect(p.x + 12, y, W - 24, 58, 'well', { r: 10 }),
        f.text(p.x + 26, y + 24, r.name, { cls: `t2 b${r.mono ? ' m' : ''}`, maxW: W - 52 }),
        f.text(p.x + 26, y + 43, r.sub, { cls: 't3 mu', maxW: W - 52 }),
      );
      // the chip sits on the right of the first line when the name leaves room
      f.add(f.chip(cx, y + 8, r.both ? 'check + report' : 'report only', { role: r.both ? 'engine' : 'mute' }).svg);
    });
  });

  const cy = 388;
  f.add(
    f.rect(28, cy, 944, 80, 's-bad', { r: 14 }),
    f.icon('lock', 46, cy + 28, 24, 'bad'),
    f.text(86, cy + 33, 'Run Archfit on untrusted code only in an isolated environment, without credentials.', { cls: 't1 k-bad', maxW: 860 }),
    f.rich(86, cy + 56, [['mu', 'The check runs one tool that executes project code: '], ['m', 'dotnet msbuild'], ['mu', ' on C# projects. The report can add the other three.']], { cls: 't3', maxW: 860 }),
  );
  return f;
}

export default [languagesTrust];
