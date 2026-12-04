'use strict';

// Run: node scripts/benchmark.js /absolute/path/to/baseline/package [output.json]
// Timings include library-call output allocation and, for mutators, input copying.
const { performance } = require('node:perf_hooks');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');
const baselinePath = process.argv[2];

if (!baselinePath) throw new Error('Supply the unpacked baseline package directory.');
const output = process.argv[3];

if (process.argv.length > 4 || baselinePath.startsWith('--') || output?.startsWith('--'))
  throw Error('Usage: benchmark BASELINE_DIRECTORY [OUTPUT_JSON]');
const format = process.env.BENCH_FORMAT || 'cjs';

if (!['cjs', 'esm'].includes(format)) throw Error('BENCH_FORMAT must be cjs or esm');
const rounds = Number(process.env.BENCH_ROUNDS || 9);
const targetMs = Number(process.env.BENCH_MS || 35);

if (!Number.isSafeInteger(rounds) || rounds < 3 || !Number.isFinite(targetMs) || targetMs <= 0)
  throw new Error('Invalid benchmark settings');
let sink = 0;
let retained;

function consume(value) {
  retained = value;
  sink =
    (sink +
      (Array.isArray(value)
        ? value.length
        : value instanceof Map
          ? value.size
          : typeof value === 'number'
            ? value
            : value
              ? 1
              : 0)) |
    0;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);

  return sorted[Math.floor(sorted.length / 2)];
}

function batch(run, iterations) {
  const begin = performance.now();

  for (let i = 0; i < iterations; i++) consume(run());

  return performance.now() - begin;
}

function calibrate(run) {
  let iterations = 1;

  for (let j = 0; j < 12; j++) {
    const elapsed = batch(run, iterations);

    if (elapsed >= targetMs / 2 || iterations >= 100000) {
      return Math.max(1, Math.min(100000, Math.ceil((iterations * targetMs) / Math.max(elapsed, 0.001))));
    }

    iterations *= 4;
  }

  return iterations;
}

const n = 10000;
const numbers = Array.from({ length: n }, (_, i) => i);
const small = numbers.slice(0, 16);
const repeats = numbers.map((i) => i % 100);
const alternatives = Array.from({ length: 128 }, (_, i) => i * 13);
const manyAlternatives = Array.from({ length: 1024 }, (_, i) => i * 17);
const records = numbers.map((i) => ({ id: i, group: i % 100, rank: (i * 16807) % 2147483647 }));
const shallow = numbers.slice(0, 200).map((id) => ({ id, active: true }));
const nested = numbers.slice(0, 100).map((id) => ({ nested: { id } }));
const chunks = numbers.map((i) => [i, i + 1]);
const deep = numbers.slice(0, 1000).map((i) => [[[i]]]);
const sparse = Array.from({ length: n }, (_, i) => i);

for (let i = 0; i < n; i += 3) delete sparse[i];
const even = (value) => (value & 1) === 0;
const id = (value) => value.id;
const rules = [
  { select: (row) => row.group, order: 'asc' },
  { select: (row) => row.rank, order: 'desc' }
];
const cases = [
  ['final038: append two values / 16', (A) => () => A.append(small.slice(), 17, 18)],
  ['final038: appendAll 16 values / 16', (A) => () => A.appendAll(small.slice(), small)],
  ['final038: replaceAll predicate / 10k', (A) => () => A.replaceAll(numbers.slice(), even, (value) => value + 1)],
  ['final038: getEach tuple path / 10k', (A) => () => A.getEach(records, ['id'])],
  ['final038: remove first of 16', (A) => () => A.remove(small.slice(), 0)],
  ['review034: copy dense 16', (A) => () => A.copy(small)],
  ['review034: copy dense 10k', (A) => () => A.copy(numbers)],
  ['review034: copy sparse 10k', (A) => () => A.copy(sparse)],
  ['review034: copy bounded 100 of 10k', (A) => () => A.copy(numbers, 5000, 5100)],
  [
    'review034: copy array-like 10k',
    (A) => {
      const input = Object.assign({ length: n }, numbers);

      return () => A.copy(input);
    }
  ],
  [
    'review034: copy typed 10k',
    (A) => {
      const input = Uint32Array.from(numbers);

      return () => A.copy(input);
    }
  ],
  ['review034: pick 16 requests', (A) => () => A.pick(numbers, small)],
  ['review034: pick 10k requests', (A) => () => A.pick(numbers, numbers)],
  ['audit: union one input / 10k distinct', (A) => () => A.union(numbers)],
  [
    'audit: union two inputs / 10k half overlap',
    (A) => {
      const other = numbers.map((x) => x + n / 2);

      return () => A.union(numbers, other);
    }
  ],
  ['audit: union three inputs / 10k repeated', (A) => () => A.union(repeats, repeats, repeats)],
  ['audit: union two small inputs / 16', (A) => () => A.union(small, small)],
  ['audit: intersect one input / 10k distinct', (A) => () => A.intersect(numbers)],
  [
    'audit: intersect two inputs / 10k half overlap',
    (A) => {
      const other = numbers.map((x) => x + n / 2);

      return () => A.intersect(numbers, other);
    }
  ],
  ['audit: intersect two small inputs / 16', (A) => () => A.intersect(small, small)],
  ['audit: insertAll 16 values / 16 destination', (A) => () => A.insertAll(small.slice(), 8, small)],
  [
    'audit: insertAll 1k values / 10k destination',
    (A) => {
      const values = numbers.slice(0, 1000);

      return () => A.insertAll(numbers.slice(), 5000, values);
    }
  ],
  [
    'audit: insertAll 100k values / 100k destination',
    (A) => {
      const values = Array.from({ length: 100000 }, (_, i) => i);

      return () => A.insertAll(values.slice(), 50000, values);
    }
  ],
  [
    'audit: insertAll self-alias / 10k',
    (A) => () => {
      const source = numbers.slice();

      return A.insertAll(source, 5000, source);
    }
  ],
  ['findAll: 10k values / 128 literal targets', (A) => () => A.findAll(numbers, alternatives)],
  ['findAllIndexes: 10k / 1024 literal targets', (A) => () => A.findAllIndexes(numbers, manyAlternatives)],
  ['findAll: 10k / 2 literal targets', (A) => () => A.findAll(numbers, [5, 7])],
  ['findAll: one item / 128 targets', (A) => () => A.findAll([0], alternatives)],
  [
    'findAll: 16 early matches / 1024 targets',
    (A) => {
      const input = new Array(16).fill(0);

      return () => A.findAll(input, manyAlternatives);
    }
  ],
  [
    'findAll: 64 early matches / 10k targets',
    (A) => {
      const input = new Array(64).fill(0);

      return () => A.findAll(input, numbers);
    }
  ],
  ['findAll: small array / 2 targets', (A) => () => A.findAll(small, [5, 7])],
  ['findAll: predicate / 10k', (A) => () => A.findAll(numbers, even)],
  ['findAll: mixed alternatives / 10k', (A) => () => A.findAll(numbers, [5, even, 7])],
  ['findIndex: absent literal / 10k', (A) => () => A.findIndex(numbers, -1)],
  ['findIndex: predicate / 10k', (A) => () => A.findIndex(numbers, (v) => v === n - 1)],
  ['count: literal / 10k', (A) => () => A.count(repeats, 42)],
  ['count: predicate / 10k', (A) => () => A.count(numbers, even)],
  [
    'count: wrapped literal / 10k',
    (A) => {
      const target = A.literal(42);

      return () => A.count(repeats, target);
    }
  ],
  ['removeAll: half / 10k', (A) => () => A.removeAll(numbers.slice(), even)],
  ['removeAll: 128 targets / 10k', (A) => () => A.removeAll(numbers.slice(), alternatives)],
  ['retainAll: half / 10k', (A) => () => A.retainAll(numbers.slice(), even)],
  ['retainAll: sparse input / 10k', (A) => () => A.retainAll(sparse.slice(), () => true)],
  ['removeAll: no matches / 10k', (A) => () => A.removeAll(numbers.slice(), -1)],
  ['flat: default depth / 10k pairs', (A) => () => A.flat(chunks)],
  ['flat: depth zero / 10k', (A) => () => A.flat(numbers, 0)],
  ['flat: infinite depth / 1k nested', (A) => () => A.flat(deep, Infinity)],
  ['flat: depth one / 16 values', (A) => () => A.flat(small)],
  ['unique: 200 distinct records', (A) => () => A.unique(shallow)],
  ['unique: 100 nested records', (A) => () => A.unique(nested)],
  ['unique: 10k primitives (control)', (A) => () => A.unique(repeats)],
  ['uniqueBy: 10k / 100 keys (control)', (A) => () => A.uniqueBy(records, (row) => row.group)],
  ['keyBy: default / 10k (control)', (A) => () => A.keyBy(records, id)],
  ['keyBy: last / 10k', (A) => () => A.keyBy(records, id, { duplicates: 'last' })],
  ['orderBy: two rules / 10k (control)', (A) => () => A.orderBy(records, rules)],
  ['groupBy: 10k / 100 groups (control)', (A) => () => A.groupBy(records, (row) => row.group)],
  ['map: 10k (control)', (A) => () => A.map(numbers, (v) => v + 1)],
  ['filter: 10k (control)', (A) => () => A.filter(numbers, even)]
];

(async () => {
  const esm = format === 'esm';
  const baseline = esm
    ? (await import(pathToFileURL(path.join(path.resolve(baselinePath), 'index.mjs')).href)).default
    : // Force directory lookup: a sibling package.json must not win over package/.
      require(path.resolve(baselinePath) + '/');
  const candidate = esm ? (await import('../package/index.mjs')).default : require('..');
  const results = [];

  if (process.env.BENCH_ISOLATE !== '0' && !process.env.BENCH_CASE) {
    const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-bench-'));
    const reports = [];

    try {
      for (const [name] of cases) {
        if (process.env.BENCH_FILTER && !new RegExp(process.env.BENCH_FILTER).test(name)) continue;
        const file = path.join(temporary, `${reports.length}.json`);
        const child = spawnSync(process.execPath, [__filename, path.resolve(baselinePath), file], {
          env: { ...process.env, BENCH_CASE: name },
          encoding: 'utf8',
          timeout: 120000
        });

        if (child.error || child.status !== 0) throw child.error || new Error(child.stderr || child.stdout);
        process.stdout.write(child.stdout);
        reports.push(JSON.parse(fs.readFileSync(file, 'utf8')));
      }

      if (!reports.length) throw new Error('No benchmark cases selected');
      const combined = { ...reports[0], isolatedCases: true, results: reports.flatMap((r) => r.results) };

      if (output) fs.writeFileSync(output, JSON.stringify(combined, null, 2) + '\n');
    } finally {
      fs.rmSync(temporary, { recursive: true, force: true });
    }

    return;
  }

  for (const [name, factory] of cases) {
    if (process.env.BENCH_CASE && name !== process.env.BENCH_CASE) continue;
    if (process.env.BENCH_FILTER && !new RegExp(process.env.BENCH_FILTER).test(name)) continue;
    const runs = [factory(baseline), factory(candidate)];

    assert.deepStrictEqual(runs[1](), runs[0](), `Output mismatch: ${name}`);
    const until = performance.now() + 150;

    do {
      batch(runs[0], 4);
      batch(runs[1], 4);
    } while (performance.now() < until);

    const iterations = runs.map(calibrate);
    const samples = [[], []];

    for (let round = 0; round < rounds; round++) {
      for (const version of round % 2 ? [1, 0] : [0, 1])
        samples[version].push((batch(runs[version], iterations[version]) * 1000) / iterations[version]);
    }

    const baselineUs = median(samples[0]),
      candidateUs = median(samples[1]);

    results.push({ name, iterations, baselineUs, candidateUs, speedup: baselineUs / candidateUs, samplesUs: samples });
    console.log(
      `${(baselineUs / candidateUs).toFixed(2).padStart(6)}x | ${baselineUs.toFixed(2).padStart(10)} -> ${candidateUs.toFixed(2).padStart(10)} us | ${name}`
    );
  }

  if (!results.length) throw new Error('No benchmark cases selected');
  const report = {
    baselineVersion: require(path.join(path.resolve(baselinePath), 'package.json')).version,
    candidateVersion: require('../package.json').version,
    timestamp: new Date().toISOString(),
    node: process.version,
    v8: process.versions.v8,
    platform: process.platform,
    arch: process.arch,
    cpu: os.cpus()[0]?.model,
    format: esm ? 'esm' : 'cjs',
    rounds,
    targetMs,
    sink,
    results
  };

  if (output) fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
  if (!retained) console.log('sink', sink);
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
