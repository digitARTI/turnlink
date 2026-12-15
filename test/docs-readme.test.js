import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { anchorsOf, checkFiles, defaultFiles, githubSlug, linksOf } from '../src/check-doc-links.js';

const readme = fileURLToPath(new URL('../README.md', import.meta.url));
const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

function quickStart() {
  // Windows checkouts can use CRLF line endings.
  const text = readFileSync(readme, 'utf8').replaceAll('\r\n', '\n');
  const start = text.indexOf('## Quick start (Claude Code)');
  assert.ok(start >= 0, 'README has a Claude Code quick start');
  const end = text.indexOf('\n## ', start + 1);
  return text.slice(start, end);
}

test('README stays under 15 KB', () => {
  assert.ok(statSync(readme).size < 15_000, `README is ${statSync(readme).size} bytes`);
});

test('Claude Code quick start has at most 15 lines of commands and config', () => {
  const blocks = [...quickStart().matchAll(/^```\w*\n([\s\S]*?)^```/gm)].map(match => match[1]);
  const lines = blocks.flatMap(block => block.split('\n').filter(line => line.trim()));
  assert.ok(lines.length > 0 && lines.length <= 15, `quick start has ${lines.length} lines`);
});

test('quick start only uses existing npm scripts and repository files', () => {
  const section = quickStart();
  for (const [, script] of section.matchAll(/npm (?:run )?(\w[\w:-]*)/g)) {
    if (script === 'ci' || script === 'install') continue;
    assert.ok(packageJson.scripts[script], `npm script ${script} exists`);
  }
  for (const [, file] of section.matchAll(/\/absolute\/path\/turnlink\/([\w./-]+\.js)/g)) {
    assert.doesNotThrow(() => statSync(fileURLToPath(new URL(`../${file}`, import.meta.url))), `${file} exists`);
  }
});

test('README and docs have no broken relative links', () => {
  assert.deepEqual(checkFiles(defaultFiles()), []);
});

test('link checker detects missing files and anchors', () => {
  assert.equal(githubSlug('Names, reconnects, and `/new`'), 'names-reconnects-and-new');
  assert.equal(githubSlug('Previous Gate 2 checkpoint — 2026-11-07'), 'previous-gate-2-checkpoint--2026-11-07');
  assert.deepEqual([...anchorsOf('# A\n## A\n```\n# not a heading\n```\n')], ['a', 'a-1']);
  assert.deepEqual(linksOf('[x](a.md#b) `[y](ignored.md)` <img src="i.svg" />'), ['a.md#b', 'i.svg']);
  const problems = checkFiles([fileURLToPath(new URL('./fixtures/broken-links.md', import.meta.url))]);
  assert.equal(problems.length, 2);
  assert.match(problems[0], /missing\.md: file not found/);
  assert.match(problems[1], /#no-such-heading: anchor not found/);
});
