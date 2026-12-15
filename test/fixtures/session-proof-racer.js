import { workerData, parentPort } from 'node:worker_threads';
import { sessionProof } from '../../src/config.js';

// Every worker leaves the barrier together, then creates or reads the same key.
const { barrier, workers, rounds, directory } = workerData;
const gate = new Int32Array(barrier);
const results = [];
for (let round = 0; round < rounds; round++) {
  Atomics.add(gate, round, 1);
  while (Atomics.load(gate, round) < workers);
  try { results.push(sessionProof('local', `codex:${round}`, directory)); } catch (error) { results.push(`error: ${error.message}`); }
}
parentPort.postMessage(results);
