// How the check reads each language, and which tools can run repository code.
// Facts: docs/languages.md, internal/extract/registry (CheckFacts, CheckTools,
// ReportTools) and internal/evidence/acquisition/checkfacts.

import { Fig } from './kit.mjs';

const ROWS = [
  { icon: 'cube', lang: 'Go', marker: [['m', 'go.mod'], ['', ' or '], ['m', 'go.work']], reader: [['b', 'Go parser'], ['', ' (built in)']], target: 'The package directory', tsub: [['m', '.'], ['', ' for the root package']] },
  { icon: 'doc', lang: 'TypeScript, JavaScript', marker: [['', 'Source files']], reader: [['m b', 'ast-grep'], ['', ' + built-in resolver']], rsub: 'relative paths, tsconfig, workspaces', target: 'The file' },
  { icon: 'doc', lang: 'Python', marker: [['m', '__init__.py'], ['', ' package or '], ['m', 'src/']], reader: [['m b', 'ast-grep'], ['', ' + built-in resolver']], rsub: 'packages and the src layout', target: 'The file' },
  { icon: 'cube', lang: 'Rust', marker: [['', 'Root '], ['m', 'Cargo.toml']], reader: [['m b', 'cargo metadata']], rsub: 'crates only', target: 'The crate directory', tsub: [['', 'site: line in '], ['m', 'Cargo.toml']] },
  { icon: 'cube', lang: 'C# (.NET)', marker: [['m', '.slnx'], ['', ', '], ['m', '.sln'], ['', ', or '], ['m', '.csproj']], reader: [['m b', 'dotnet msbuild']], rsub: 'project references', target: 'The project directory', tsub: [['', 'site: line in the project file']] },
];

export function languagesRead() {
  const f = new Fig({
    file: 'languages-read',
    title: 'What the check reads in each language',
    desc: 'A table of five languages. For each language, it shows the project marker, the tool that reads imports, and what a first-party import targets. Go uses go.mod or go.work, the built-in Go parser, and the package directory. TypeScript and JavaScript use source files, ast-grep with a built-in resolver, and the file. Python uses a package or src layout, ast-grep with a built-in resolver, and the file. Rust uses the root Cargo.toml, cargo metadata, and the crate directory. C# uses a solution or project file, dotnet msbuild, and the project directory. A missing tool or an import that does not resolve gives unknown, never pass.',
    h: 488,
  });
  f.stage();

  const X = { lang: 52, marker: 262, a1: 462, reader: 490, a2: 738, target: 766 };
  const top = (i) => 58 + 56 * i;
  f.add(
    f.text(X.lang, 40, 'LANGUAGE', { cls: 'cap' }),
    f.text(X.marker, 40, 'PROJECT MARKER', { cls: 'cap' }),
    f.text(X.reader, 40, 'READ WITH', { cls: 'cap' }),
    f.text(X.target, 40, 'AN IMPORT TARGETS', { cls: 'cap' }),
  );
  ROWS.forEach((r, i) => {
    const y = top(i);
    const mid = y + 24;
    f.add(
      f.rect(28, y, 944, 48, 'card', { r: 12 }),
      f.icon(r.icon, 44, mid - 10, 20, 'n'),
      f.text(X.lang + 26, mid + 4.6, r.lang, { cls: 't2 b', maxW: 160 }),
      f.rich(X.marker, mid + 4.6, r.marker, { cls: 't3', maxW: 196 }),
      f.arrow([[X.a1 - 10, mid], [X.a1 + 14, mid]]),
      f.arrow([[X.a2 - 10, mid], [X.a2 + 14, mid]]),
    );
    if (r.rsub) {
      f.add(f.rich(X.reader, mid - 3, r.reader, { cls: 't2', maxW: 236 }), f.text(X.reader, mid + 13, r.rsub, { cls: 't3 mu', maxW: 236 }));
    } else f.add(f.rich(X.reader, mid + 4.6, r.reader, { cls: 't2', maxW: 236 }));
    if (r.tsub) {
      f.add(f.text(X.target, mid - 3, r.target, { cls: 't2 b', maxW: 210 }), f.rich(X.target, mid + 13, r.tsub, { cls: 't3 mu', maxW: 236 }));
    } else f.add(f.text(X.target, mid + 4.6, r.target, { cls: 't2 b', maxW: 210 }));
  });

  const ly = top(5) + 4;
  f.add(
    f.rect(28, ly, 944, 40, 'well', { r: 10 }),
    f.rich(52, ly + 25, [['b', 'Literals'], ['mu', '  Strings for the '], ['m mu', 'duplication'], ['mu', ' rule: the Go parser for Go, '], ['m mu', 'ast-grep'], ['mu', ' for the other languages.']], { cls: 't2', maxW: 880 }),
  );
  const fy = ly + 54;
  f.add(
    f.rect(28, fy, 944, 52, 's-warn', { r: 12 }),
    f.icon('question', 44, fy + 16, 20, 'warn'),
    f.rich(80, fy + 31, [['b', 'A tool that is missing, or an import that does not resolve, gives '], ['m b', 'unknown'], ['b', '. It never gives '], ['m b', 'pass'], ['b', '.']], { cls: 't2 k-warn', maxW: 760 }),
    f.pill(838, fy + 13, 112, 26, 'unknown', 'warn', { glyph: 'question' }),
  );
  return f;
}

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

export default [languagesRead, languagesTrust];
