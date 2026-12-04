'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function fixture(t, major) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-compiler-runner-'));

  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const directory of ['scripts', 'package', 'test/types', 'test/types-exact']) {
    fs.mkdirSync(path.join(root, directory), { recursive: true });
  }

  fs.copyFileSync(path.join(__dirname, 'test-types.js'), path.join(root, 'scripts/test-types.js'));
  fs.writeFileSync(
    path.join(root, 'scripts/package-layout.js'),
    "const path = require('node:path'); const root = path.resolve(__dirname, '..'); module.exports = { root, packageRoot: path.join(root, 'package') };"
  );
  fs.writeFileSync(path.join(root, 'package/index.js'), 'module.exports = {};');
  fs.writeFileSync(path.join(root, 'test/types/tsconfig.json'), JSON.stringify({ compilerOptions: {} }));
  fs.writeFileSync(path.join(root, 'test/types/control.cts'), 'export {};');
  fs.writeFileSync(path.join(root, 'test/types-exact/control.cts'), 'export {};');
  const compiler = path.join(root, 'compiler.cjs');
  const observations = path.join(root, 'observations.jsonl');

  // This executable models compiler CLI support, not declaration correctness.
  // Actual compiler versions exercise the declarations in the compatibility gate.
  fs.writeFileSync(
    compiler,
    `
    const fs = require('node:fs');
    const path = require('node:path');
    if (process.argv[2] === '--version') {
      console.log('Version ${major}.0.0');
    } else {
      const input = process.argv[3];
      const file = fs.statSync(input).isDirectory() ? path.join(input, 'tsconfig.json') : input;
      const config = JSON.parse(fs.readFileSync(file, 'utf8')).compilerOptions;
      fs.appendFileSync(process.env.COMPILER_OBSERVATIONS, JSON.stringify(config) + '\\n');
      if (process.env.FAIL_MODERN === '1' && config.moduleResolution === 'Node16') {
        console.error('unexpected-modern-compiler-failure');
        process.exit(1);
      }
      if (config.moduleResolution === 'node' && (${major} >= 7 || (${major} === 6 && config.ignoreDeprecations !== '6.0'))) {
        console.error('unsupported-legacy-resolution');
        process.exit(1);
      }
    }
  `
  );

  return {
    observations,
    run(env = {}) {
      return spawnSync(process.execPath, ['scripts/test-types.js', '--compiler', compiler], {
        cwd: root,
        encoding: 'utf8',
        timeout: 15000,
        env: {
          ...process.env,
          NODE_PATH: path.dirname(path.dirname(require.resolve('typescript/package.json'))),
          COMPILER_OBSERVATIONS: observations,
          ...env
        }
      });
    }
  };
}

for (const major of [5, 6, 7]) {
  test('type runner exercises supported normal/exact modes with compiler major ' + major, (t) => {
    const { run, observations } = fixture(t, major);
    const result = run();

    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const configs = fs.readFileSync(observations, 'utf8').trim().split('\n').map(JSON.parse);

    assert.equal(configs.length, major >= 7 ? 6 : 8);
    for (const exact of [false, true]) {
      const selected = configs.filter((config) => config.exactOptionalPropertyTypes === exact);

      assert.deepEqual(
        selected.map((config) => config.moduleResolution),
        major >= 7 ? ['NodeNext', 'Node16', 'Bundler'] : ['NodeNext', 'Node16', 'Bundler', 'node']
      );
      if (major === 6) assert.equal(selected[3].ignoreDeprecations, '6.0');
    }

    if (major >= 7) assert.match(result.stdout, /SKIP legacy Node.*removed/);
  });
}

test('type runner propagates modern compiler errors rather than treating them as unsupported modes', (t) => {
  const { run } = fixture(t, 7);
  const result = run({ FAIL_MODERN: '1' });

  assert.ifError(result.error);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /unexpected-modern-compiler-failure/);
});

test('type runner rejects duplicate and missing option values before starting a compiler', () => {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, 'test-types.js'), 'utf8');

  for (const args of [
    ['--compiler', 'one.js', '--compiler', 'two.js'],
    ['--package', 'one', '--package', 'two'],
    ['--package', '--compiler']
  ]) {
    let started = false;
    const resolve = (name) => {
      if (name === 'node:child_process') {
        return {
          execFileSync() {
            started = true;
            throw Error('Compiler started');
          }
        };
      }

      return require(name.startsWith('.') ? path.join(__dirname, name) : name);
    };

    resolve.resolve = require.resolve;
    assert.throws(
      () =>
        vm.runInNewContext(source, {
          require: resolve,
          __dirname,
          process: { argv: ['node', 'test-types.js', ...args], execPath: process.execPath }
        }),
      /Duplicate option|Expected --compiler/
    );
    assert.equal(started, false);
  }
});
