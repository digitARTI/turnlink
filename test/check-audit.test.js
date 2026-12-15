import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAudit } from '../src/check-audit.js';

const exceptions = { tar: ['GHSA-aaaa-aaaa-aaaa'] };
const advisory = (name, id, severity = 'high') => ({ name, severity, title: id, url: `https://github.com/advisories/${id}` });
const report = (...via) => ({ auditReportVersion: 2, vulnerabilities: { package: { via } } });

test('audit check accepts only the listed advisory of the listed package', () => {
  const accepted = evaluateAudit(report(advisory('tar', 'GHSA-aaaa-aaaa-aaaa'), 'tar'), exceptions);
  assert.equal(accepted.blocking.length, 0);
  assert.equal(accepted.excepted.length, 1);
  for (const unlisted of [advisory('tar', 'GHSA-bbbb-bbbb-bbbb'), advisory('ws', 'GHSA-aaaa-aaaa-aaaa'), advisory('ws', 'GHSA-cccc-cccc-cccc', 'critical')]) {
    assert.equal(evaluateAudit(report(unlisted), exceptions).blocking.length, 1);
  }
});

test('audit check ignores lower severities and reports stale exceptions', () => {
  const result = evaluateAudit(report(advisory('glob', 'GHSA-dddd-dddd-dddd', 'moderate')), exceptions);
  assert.deepEqual(result, { blocking: [], excepted: [], stale: ['tar GHSA-aaaa-aaaa-aaaa'] });
});

test('audit check fails closed when npm audit returns no report', () => {
  for (const bad of [null, {}, { error: { summary: 'registry unavailable' } }, { auditReportVersion: 2 }]) {
    assert.throws(() => evaluateAudit(bad, exceptions), /usable report/);
  }
});
