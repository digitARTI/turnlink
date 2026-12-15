import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { once } from 'node:events';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { digest, sessionProof } from '../src/config.js';
import { createPrivate, privateTemp } from '../src/storage.js';

test('concurrent creators of one session proof never read a partial key', { timeout: 120000 }, async t => {
  const root = privateTemp(join(tmpdir(), 'turnlink-proof-race-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const directory = join(root, 'proofs'), workers = 4;
  sessionProof('local', 'codex:setup', directory);
  // Windows verifies every new key file through PowerShell, so keep it short.
  const rounds = process.platform === 'win32' ? 5 : 200;
  const barrier = new SharedArrayBuffer(rounds * Int32Array.BYTES_PER_ELEMENT);
  const results = await Promise.all(Array.from({ length: workers }, async () => {
    const worker = new Worker(new URL('./fixtures/session-proof-racer.js', import.meta.url), { workerData: { barrier, workers, rounds, directory } });
    const [message] = await once(worker, 'message'); return message;
  }));
  for (let round = 0; round < rounds; round++) {
    const proofs = new Set(results.map(result => result[round]));
    assert.equal(proofs.size, 1, `round ${round}: ${[...proofs].filter(value => value.startsWith('error')).join(', ') || 'different keys'}`);
    assert.match([...proofs][0], /^[a-f0-9]{64}$/);
  }
  assert.deepEqual(readdirSync(join(directory, digest('local'))).filter(name => !name.endsWith('.key')), []);
});

test('private creation never replaces an existing file or leaves temporary files', t => {
  const root = privateTemp(join(tmpdir(), 'turnlink-create-private-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, 'secret.key');
  assert.equal(createPrivate(path, 'first'), true);
  assert.equal(createPrivate(path, 'second'), false);
  assert.equal(readFileSync(path, 'utf8'), 'first');
  assert.deepEqual(readdirSync(root), ['secret.key']);
  assert.throws(() => createPrivate(join(root, 'missing', 'secret.key'), 'x'), { code: 'ENOENT' });
  assert.equal(existsSync(join(root, 'missing')), false);
});
