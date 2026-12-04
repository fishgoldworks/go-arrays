'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { runNodeTests } = require('./run-node-tests');
const { isTemporaryDirectory, temporaryDirectoryPatterns } = require('./lib/temporary-directories');
const root = path.resolve(__dirname, '..');
// Discover only runtime tests; artifact and tooling gates have their own commands.
const files = fs
  .readdirSync(path.join(root, 'test'))
  .filter((name) => name.endsWith('.test.js'))
  .sort()
  .map((name) => path.join('test', name));

if (!files.length) throw Error('No runtime tests found.');
const input = process.argv.slice(2);
const coverage = input[0] === '--coverage' || input[0] === '--coverage-esm';
const esm = input[0] === '--coverage-esm';
const directory = esm ? 'package/esm' : 'src';
const extension = esm ? '.mjs' : '.js';
const entrypoints = esm ? ['package/index.mjs'] : ['index.js', 'index.mjs'];
const args = coverage
  ? [
      ...(esm ? ['--import', './scripts/esm-setup.mjs'] : []),
      '--test-reporter=tap',
      '--experimental-test-coverage',
      '--test-coverage-include=' + directory + '/**/*' + extension,
      ...entrypoints.map((file) => '--test-coverage-include=' + file),
      '--test-coverage-lines=100',
      '--test-coverage-branches=99.7',
      '--test-coverage-functions=100'
    ]
  : input;

if (coverage && input.length !== 1) throw new Error('Coverage gates require the complete runtime suite.');

if (args.includes('--experimental-test-coverage')) {
  for (const prefix of ['src/', 'package/esm/']) {
    for (const pattern of temporaryDirectoryPatterns()) args.push('--test-coverage-exclude=' + prefix + pattern);
  }
}

const result = runNodeTests([...args, ...files], {
  cwd: root,
  ...(coverage
    ? { stdio: ['inherit', 'pipe', 'inherit'], encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
    : { stdio: 'inherit' })
});

if (result.error) throw result.error;
if (coverage) {
  process.stdout.write(result.stdout);
  if (result.status === 0) {
    const { readdirSync, statSync } = fs;
    const assertCoverageInventory = require('./lib/coverage-inventory');
    const sourceRoot = path.join(root, directory);
    const modules = readdirSync(sourceRoot, { recursive: true })
      .filter((file) => file.endsWith(extension))
      .filter((file) => !file.split(path.sep).slice(0, -1).some(isTemporaryDirectory))
      .filter((file) => statSync(path.join(sourceRoot, file)).isFile())
      .map((file) => directory + '/' + file.split(path.sep).join('/'));

    assertCoverageInventory(result.stdout, [...entrypoints, ...modules.sort()]);
  }
}

process.exitCode = result.status ?? 1;
