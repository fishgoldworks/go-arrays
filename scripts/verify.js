'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { root } = require('./package-layout');
const metadata = require('../package.json');
const { testEnvironment } = require('./run-node-tests');
const args = process.argv.slice(2);
const seen = new Set();
let all = false;
let supplied;

for (let index = 0; index < args.length; index++) {
  const flag = args[index];

  if (seen.has(flag)) throw Error('Usage: node scripts/verify.js [--all] [--tarball PATH]');
  seen.add(flag);
  if (flag === '--all') all = true;
  else if (flag === '--tarball' && args[index + 1] && !args[index + 1].startsWith('--'))
    supplied = path.resolve(args[++index]);
  else throw Error('Usage: node scripts/verify.js [--all] [--tarball PATH]');
}

if (!process.env.npm_execpath) throw Error('Run npm run verify');
let candidate;

if (supplied) {
  assert.ok(fs.statSync(supplied).isFile(), 'Supplied tarball must be a file');
  const generated = path.join(root, 'package');
  const output = fs.existsSync(generated) ? fs.realpathSync(generated) : generated;
  const relatives = [path.relative(generated, supplied), path.relative(output, fs.realpathSync(supplied))];

  assert.ok(
    relatives.every(
      (relative) => relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)
    ),
    'Supplied tarball must be outside generated package/'
  );
  candidate = { tarball: supplied, sha256: readDigest(supplied) };
}

function readDigest(tarball) {
  return createHash('sha256').update(fs.readFileSync(tarball)).digest('hex');
}

function assertCandidateUnchanged() {
  assert.equal(readDigest(candidate.tarball), candidate.sha256, 'Candidate changed during verification');
}

function npm([command, name, ...args]) {
  if (candidate) {
    assertCandidateUnchanged();
  }

  execFileSync(process.execPath, [process.env.npm_execpath, command, name, '--if-present=false', ...args], {
    cwd: root,
    stdio: 'inherit',
    env: testEnvironment(process.env)
  });

  if (candidate) {
    assertCandidateUnchanged();
  }
}

for (const command of [
  'lint',
  'format:check',
  'test:tooling',
  'test:release',
  'build',
  'test:docs',
  'test:syntax',
  'coverage',
  'coverage:esm',
  'test:types',
  'test:build',
  'test:artifacts'
])
  npm(['run', command]);
if (!candidate) {
  require('./pack-package').packExisting();
  const tarball = path.join(root, 'artifacts', metadata.name + '-' + metadata.version + '.tgz');

  candidate = { tarball, sha256: readDigest(tarball) };
}

npm(['run', 'test:package', '--', '--tarball', candidate.tarball]);
for (const command of ['test:mutations', 'test:esm-context', 'test:mutations:types']) npm(['run', command]);

if (all) npm(['run', 'test:browser', '--', '--tarball', candidate.tarball]);

fs.writeFileSync(candidate.tarball + '.sha256', candidate.sha256 + '  ' + path.basename(candidate.tarball) + '\n');
console.log('Verified candidate SHA-256: ' + candidate.sha256);
