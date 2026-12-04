// The figure list. Each module returns a Fig; build.mjs writes two files for it.

import cache from './cache.mjs';
import check from './check.mjs';
import context from './context.mjs';
import coupling from './coupling.mjs';
import evidence from './evidence.mjs';
import gates from './gates.mjs';
import goals from './goals.mjs';
import judgment from './judgment.mjs';
import layers from './layers.mjs';
import owner from './owner.mjs';
import ports from './ports.mjs';
import report from './report.mjs';
import workflow from './workflow.mjs';

export const FIGURES = [context, goals, check, gates, judgment, owner, report, layers, ports, evidence, cache, workflow, ...coupling];

export function render() {
  const files = new Map();
  for (const make of FIGURES) {
    const fig = make();
    for (const theme of ['light', 'dark']) files.set(`${fig.file}-${theme}.svg`, fig.svg(theme));
  }
  return files;
}
