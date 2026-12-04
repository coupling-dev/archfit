// Writes the documentation figures to docs/assets.
//
//   node figures/build.mjs [outDir]
//
// The default output is docs/assets. A test compares the committed files with
// the output of render(), so a figure change needs a rebuild in the same commit.

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render } from './index.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ASSETS = path.resolve(here, '../../../../docs/assets');

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = path.resolve(process.argv[2] ?? ASSETS);
  mkdirSync(out, { recursive: true });
  for (const [name, svg] of render()) writeFileSync(path.join(out, name), svg);
  console.log(`wrote ${render().size} figures to ${out}`);
}
