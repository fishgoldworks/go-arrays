'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
const { testEnvironment } = require('./run-node-tests');
const { packageRoot, generatePackage } = require('./package-layout');
const args = process.argv.slice(2);

if (args.length && (args.length !== 2 || args[0] !== '--tarball' || !args[1] || args[1].startsWith('--'))) {
  throw new Error('Usage: npm run test:package -- [--tarball PATH]');
}

const options = require('./test-runtime').parseArguments(args);
const npmCli = process.env.npm_execpath;

assert.ok(npmCli, 'Run this check with npm run test:package.');
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-package-'));

function run(command, args, cwd, env = process.env) {
  const result = spawnSync(command, args, {
    cwd,
    env: testEnvironment(env),
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 120_000
  });

  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')}\n${result.stdout}\n${result.stderr}`);

  return result.stdout;
}

function npm(args, cwd) {
  return run(process.execPath, [npmCli, ...args], cwd);
}

try {
  const packed = options.tarball
    ? { filename: options.tarball }
    : JSON.parse(npm(['pack', '--json', '--ignore-scripts', '--pack-destination', temporary], packageRoot))[0];
  const tarball = options.tarball || path.join(temporary, packed.filename);
  // Source/generator output is authoritative, not a possibly stale package/ tree.
  const generated = generatePackage();
  const expected = [...generated.keys()].sort();
  const consumer = path.join(temporary, 'consumer');

  fs.mkdirSync(consumer);
  fs.writeFileSync(
    path.join(consumer, 'package.json'),
    JSON.stringify({ name: 'go-arrays-consumer-test', private: true, type: 'commonjs' })
  );
  npm(
    [
      'install',
      tarball,
      '--offline',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
      '--package-lock=false',
      '--cache',
      path.join(temporary, 'cache')
    ],
    consumer
  );
  const installed = path.join(consumer, 'node_modules', 'go-arrays');
  const paths = fs
    .readdirSync(installed, { recursive: true })
    .filter((file) => fs.statSync(path.join(installed, file)).isFile())
    .map((file) => file.replaceAll(path.sep, '/'));

  assert.deepEqual(paths.sort(), expected, 'Exact consumer inventory');
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(installed, 'package.json'))).version,
    require('../package.json').version
  );
  for (const document of ['README.md', 'docs/API.md']) {
    const markdown = fs.readFileSync(path.join(installed, document), 'utf8');

    for (const [, target] of markdown.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(?:https?:|mailto:|#)/.test(target)) continue;
      const file = target.split('#')[0];

      assert.ok(
        fs.existsSync(path.resolve(installed, path.dirname(document), file)),
        'Missing packaged documentation link: ' + target
      );
    }
  }

  for (const file of expected)
    assert.deepEqual(
      fs.readFileSync(path.join(installed, file)),
      Buffer.from(generated.get(file), 'utf8'),
      'Installed bytes differ from current source: ' + file
    );
  require('./lib/check-library-readme.cjs').checkPackage(installed);
  require('./docs.js').validateLinks(installed);
  require('./test-examples.js').runAll(installed, consumer);
  const entryCode = `
    const assert = require('node:assert/strict');
    const fs = require('node:fs');
    const path = require('node:path');
    const arrays = require('go-arrays');
    assert.equal(Object.keys(arrays).length, 60);
    for (const name of Object.keys(arrays)) {
      for (const specifier of ['go-arrays/' + name, 'go-arrays/' + name + '.js', 'go-arrays/src/' + name, 'go-arrays/src/' + name + '.js']) {
        assert.equal(require(specifier), arrays[name]);
      }
    }
    assert.equal(Object.keys(require('go-arrays/package.json').dependencies || {}).length, 0);
    assert.throws(() => require('go-arrays/internal/equal'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
    assert.throws(() => require('go-arrays/src/internal/equal'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
    assert.throws(() => require('go-arrays/esm/internal/equal.mjs'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
    assert.ok(fs.realpathSync(require.resolve('go-arrays')).startsWith(fs.realpathSync(process.cwd()) + path.sep));
    console.log('CJS root and all 240 supported leaf specifiers passed.');
  `;

  process.stdout.write(run(process.execPath, ['-e', entryCode], consumer));
  process.stdout.write(
    run(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `
    import assert from 'node:assert/strict';
    import arrays, * as named from 'go-arrays';
    assert.equal(Object.keys(named).length, 61);
    for (const [name, fn] of Object.entries(arrays)) {
      assert.equal(named[name], fn);
      for (const specifier of ['go-arrays/' + name, 'go-arrays/' + name + '.js', 'go-arrays/src/' + name, 'go-arrays/src/' + name + '.js']) {
        const leaf = await import(specifier);
        assert.equal(leaf.default, fn);
        assert.equal(leaf[name], fn);
      }
    }
    assert.deepEqual(arrays.removeAt([0, 1, 2, 3], [1, 3]), [0, 2]);
    console.log('ESM root, named exports and all 240 leaf default/named imports passed.');
  `
      ],
      consumer
    )
  );
  // Execute the complete suite against the installed artifact, not the workspace source.
  const testDirectory = path.join(consumer, 'test');

  fs.mkdirSync(testDirectory);
  const testFiles = [];

  for (const name of fs.readdirSync(path.join(root, 'test')).filter((name) => name.endsWith('.test.js'))) {
    let source = fs.readFileSync(path.join(root, 'test', name), 'utf8');

    source = source
      .replaceAll("require('..')", "require('go-arrays')")
      .replaceAll("require.resolve('..')", "require.resolve('go-arrays')");
    const destination = path.join(testDirectory, name);

    fs.writeFileSync(destination, source);
    testFiles.push(destination);
  }

  const output = run(process.execPath, ['--test', '--test-reporter=tap', ...testFiles], consumer, {
    ...process.env,
    ARRAYS_TEST_ROOT: path.join(consumer, 'node_modules', 'go-arrays')
  });

  process.stdout.write(
    output
      .split('\n')
      .filter((line) => /^# (tests|pass|fail|skipped|cancelled)/.test(line))
      .join('\n') + '\n'
  );
  const esmOutput = run(
    process.execPath,
    [
      '--import',
      pathToFileURL(path.join(root, 'scripts', 'esm-setup.mjs')).href,
      '--test',
      '--test-reporter=tap',
      ...testFiles
    ],
    consumer,
    {
      ...process.env,
      ARRAYS_TEST_ROOT: path.join(consumer, 'node_modules', 'go-arrays')
    }
  );

  console.log('Full installed native ESM suite:');
  process.stdout.write(
    esmOutput
      .split('\n')
      .filter((line) => /^# (tests|pass|fail|skipped|cancelled)/.test(line))
      .join('\n') + '\n'
  );
  // Resolve typings through the package export map in a genuinely separate consumer.
  process.stdout.write(
    run(process.execPath, [path.join(__dirname, 'test-types.js'), '--package', installed], consumer)
  );
  require('./test-runtime').runInstalled(consumer);
  console.log('Packed CJS/ESM and exact-optional type checks passed. Package: ' + expected.length + ' files.');
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
