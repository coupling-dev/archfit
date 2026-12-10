// The figure list. Each module returns a Fig; build.mjs writes two files for it.

import cache from './cache.mjs';
import check from './check.mjs';
import commands from './commands.mjs';
import configuration from './configuration.mjs';
import context from './context.mjs';
import coupling from './coupling.mjs';
import couplingPath from './coupling-path.mjs';
import development from './development.mjs';
import evidence from './evidence.mjs';
import gates from './gates.mjs';
import hero from './hero.mjs';
import judgment from './judgment.mjs';
import languages from './languages.mjs';
import onboarding from './onboarding.mjs';
import layers from './layers.mjs';
import ports from './ports.mjs';
import report from './report.mjs';
import status from './status.mjs';
import system from './system.mjs';
import userGuide from './user-guide.mjs';
import workflow from './workflow.mjs';

export const FIGURES = [context, check, gates, judgment, report, layers, ports, evidence, cache, workflow, ...coupling, couplingPath, ...userGuide, ...languages, development, ...commands, ...configuration, ...onboarding, hero, system, status];

export function render() {
  const files = new Map();
  for (const make of FIGURES) {
    const fig = make();
    for (const theme of ['light', 'dark']) files.set(`${fig.file}-${theme}.svg`, fig.svg(theme));
  }
  return files;
}
