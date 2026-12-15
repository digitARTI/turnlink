#!/usr/bin/env node
// Fails on any high or critical npm advisory that is not a reviewed exception.
// Exceptions match one package and one advisory, so new advisories still fail.
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Reviewed 2026-12-15. tar 7 comes only from @opencode/plugin -> @opencode/util
// -> pacote / node-gyp. The broker, MCP server and OpenCode plugin entry points
// do not load it. Forcing tar 8 breaks pacote extraction, and pacote 22 still
// requires tar 7. Remove these once @opencode/plugin resolves tar >= 8.0.2.
export const EXCEPTIONS = {
  tar: [
    'GHSA-25mm-r35j-6hgm',
    'GHSA-343g-5v7x-x325',
    'GHSA-3wwj-8j6r-q339',
    'GHSA-4pf9-5fpx-xmr6',
    'GHSA-5qxq-cgm8-6j7r',
    'GHSA-6wwr-g865-f46r',
    'GHSA-72fp-85cc-g945',
    'GHSA-7c32-79xj-j3jp',
    'GHSA-9239-v992-p74f',
    'GHSA-98v3-7xjr-fg83',
    'GHSA-9hmx-4f52-v64x',
    'GHSA-ffhw-4r4q-5cwv',
    'GHSA-gvrf-jx37-rjv5',
    'GHSA-hqgx-p3r3-2cfg',
    'GHSA-jmj2-9c5q-vw73',
    'GHSA-mhqm-9wj8-w7r4',
    'GHSA-mpg7-vg3p-wc3m',
    'GHSA-qv2w-fc3h-pm27',
    'GHSA-rgjp-p5j7-w36x',
    'GHSA-wpwg-r92p-fjjh',
    'GHSA-xm6h-2993-3ch9',
  ],
};

export function evaluateAudit(report, exceptions = EXCEPTIONS) {
  if (!report || report.error || report.auditReportVersion !== 2 || !report.vulnerabilities || typeof report.vulnerabilities !== 'object') {
    throw new Error(`npm audit did not return a usable report: ${report?.error?.summary ?? report?.message ?? 'unexpected format'}`);
  }
  const found = new Map();
  for (const { via } of Object.values(report.vulnerabilities)) {
    for (const advisory of via) {
      // String entries only point to another package in the same report.
      if (typeof advisory === 'string' || !['high', 'critical'].includes(advisory.severity)) continue;
      const id = advisory.url.split('/').pop();
      found.set(`${advisory.name} ${id}`, { name: advisory.name, id, severity: advisory.severity, title: advisory.title });
    }
  }
  const isException = ({ name, id }) => Object.hasOwn(exceptions, name) && exceptions[name].includes(id);
  const all = [...found.values()];
  return {
    blocking: all.filter(advisory => !isException(advisory)),
    excepted: all.filter(isException),
    stale: Object.entries(exceptions).flatMap(([name, ids]) => ids.map(id => `${name} ${id}`)).filter(key => !found.has(key)),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // A shell is needed to run npm.cmd on Windows; the command is constant.
  const result = spawnSync('npm audit --json', { cwd: root, shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  try {
    if (result.error) throw result.error;
    const { blocking, excepted, stale } = evaluateAudit(JSON.parse(result.stdout));
    for (const { name, id, severity, title } of blocking) console.error(`${severity}: ${name} ${id}: ${title}`);
    for (const key of stale) console.warn(`Exception no longer needed: ${key}`);
    console.log(`${blocking.length} blocking high/critical advisories, ${excepted.length} reviewed exceptions`);
    process.exitCode = blocking.length ? 1 : 0;
  } catch (error) {
    console.error(`Audit check failed: ${error.message}`);
    if (result.stderr) console.error(result.stderr);
    process.exitCode = 1;
  }
}
