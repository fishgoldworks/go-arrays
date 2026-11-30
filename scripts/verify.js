'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { root } = require('./package-layout');
const metadata = require('../package.json');
const all = process.argv.length === 3 && process.argv[2] === '--all';

if (process.argv.length > 2 && !all) throw Error('Usage: node scripts/verify.js [--all]');
if (!process.env.npm_execpath) throw Error('Run npm run verify');
let candidate;

function readDigest(tarball) {
  return createHash('sha256').update(fs.readFileSync(tarball)).digest('hex');
}

function assertCandidateUnchanged() {
  assert.equal(readDigest(candidate.tarball), candidate.sha256, 'Candidate changed during verification');
}

function npm(args) {
  if (candidate) {
    assertCandidateUnchanged();
  }

  execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd: root, stdio: 'inherit' });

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
require('./pack-package').packExisting();
const tarball = path.join(root, 'artifacts', metadata.name + '-' + metadata.version + '.tgz');

candidate = { tarball, sha256: readDigest(tarball) };
npm(['run', 'test:package', '--', '--tarball', candidate.tarball]);
for (const command of ['test:mutations', 'test:esm-context', 'test:mutations:types']) npm(['run', command]);

if (all) npm(['run', 'test:browser', '--', '--tarball', candidate.tarball]);

console.log('Verified candidate SHA-256: ' + candidate.sha256);
