'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function fixture(t, { directory = 'baseline', main = 'index.js', sibling = false, source } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-benchmark-test-'));
  const baseline = path.join(root, directory);

  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const folder of ['scripts', 'benchmarks', 'package', directory]) {
    fs.mkdirSync(path.join(root, folder), { recursive: true });
  }

  fs.copyFileSync(path.join(__dirname, '../scripts/benchmark.js'), path.join(root, 'scripts/benchmark.js'));
  fs.copyFileSync(
    path.join(__dirname, 'benchmark-collections.js'),
    path.join(root, 'benchmarks/benchmark-collections.js')
  );
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ version: '1.0.0' }));
  fs.writeFileSync(path.join(root, 'index.js'), 'exports.copy = (array) => array.slice();');
  fs.writeFileSync(path.join(root, 'package/index.mjs'), 'export default { copy: (array) => array.slice() };');
  fs.writeFileSync(
    path.join(baseline, 'package.json'),
    JSON.stringify({ version: '0.3.7', main: main === 'index.js' ? undefined : main })
  );
  fs.writeFileSync(path.join(baseline, main), source || 'exports.copy = (array) => array.slice();');
  fs.writeFileSync(path.join(baseline, 'index.mjs'), 'export default { copy: (array) => array.slice() };');
  if (sibling) fs.writeFileSync(baseline + '.json', JSON.stringify({ version: '1.0.0', copy: 'not the API' }));
  const report = path.join(root, 'report.json');

  return {
    report,
    run(overrides = {}, args = []) {
      const env = {
        ...process.env,
        BENCH_CASE: '',
        BENCH_FILTER: '^review034: copy dense 16$',
        BENCH_FORMAT: 'cjs',
        BENCH_ISOLATE: '0',
        BENCH_ROUNDS: '3',
        BENCH_MS: '1',
        ...overrides
      };

      delete env.NODE_TEST_CONTEXT;

      return spawnSync(process.execPath, ['scripts/benchmark.js', baseline, report, ...args], {
        cwd: root,
        encoding: 'utf8',
        timeout: 15000,
        env
      });
    }
  };
}

function successful(result, report) {
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const data = JSON.parse(fs.readFileSync(report, 'utf8'));

  assert.equal(data.baselineVersion, '0.3.7');
  assert.equal(data.candidateVersion, '1.0.0');
  assert.equal(data.results.length, 1);
  assert.equal(data.results[0].name, 'review034: copy dense 16');
  assert.equal(data.results[0].samplesUs.length, 2);
  for (const samples of data.results[0].samplesUs) assert.equal(samples.length, 3);

  return data;
}

test('benchmark accepts an ordinary directory with an index fallback', (t) => {
  const { run, report } = fixture(t);

  successful(run(), report);
});

for (const isolate of ['0', '1']) {
  test('benchmark honours directory main beside a sibling JSON file, isolation=' + isolate, (t) => {
    const { run, report } = fixture(t, { directory: 'package', main: 'entry.cjs', sibling: true });
    const data = successful(run({ BENCH_ISOLATE: isolate }), report);

    assert.equal(data.isolatedCases === true, isolate === '1');
  });
}

test('benchmark retains native ESM directory support', (t) => {
  const { run, report } = fixture(t);

  assert.equal(successful(run({ BENCH_FORMAT: 'esm' }), report).format, 'esm');
});

test('benchmark propagates unexpected isolated worker failures without a success report', (t) => {
  const { run, report } = fixture(t, {
    source:
      "let calls = 0; exports.copy = (array) => { if (++calls > 1) throw Error('benchmark-worker-failure'); return array.slice(); };"
  });
  const result = run({ BENCH_ISOLATE: '1' });

  assert.ifError(result.error);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /benchmark-worker-failure/);
  assert.equal(fs.existsSync(report), false);
});

for (const isolate of ['0', '1']) {
  test('benchmark rejects a filter that selects no cases, isolation=' + isolate, (t) => {
    const { run, report } = fixture(t);
    const result = run({ BENCH_ISOLATE: isolate, BENCH_FILTER: '^missing-case$' });

    assert.ifError(result.error);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /No benchmark cases selected/);
    assert.equal(fs.existsSync(report), false);
  });
}

for (const kind of ['format', 'extra argument']) {
  test('benchmark rejects unsupported ' + kind + ' without writing a report', (t) => {
    const { run, report } = fixture(t);
    const result = kind === 'format' ? run({ BENCH_FORMAT: 'mjs' }) : run({}, ['--unexpected']);

    assert.ifError(result.error);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /BENCH_FORMAT|Usage/);
    assert.equal(fs.existsSync(report), false);
  });
}
