'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { root, packageRoot } = require('./package-layout');

// The verifier already owns its build; validate and pack those exact bytes.
function packExisting() {
  if (!process.env.npm_execpath) throw Error('Run npm run pack:package');
  const directory = path.join(root, 'artifacts');

  fs.mkdirSync(directory, { recursive: true });
  execFileSync(process.execPath, [path.join(__dirname, 'test-artifacts.js')], { cwd: root, stdio: 'inherit' });
  const metadata = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
  const expectedFilename = metadata.name.replace(/^@/, '').replace('/', '-') + '-' + metadata.version + '.tgz';
  const staging = fs.mkdtempSync(path.join(directory, '.pack-'));
  let candidate;
  let failed = false;
  let failure;

  try {
    const packed = JSON.parse(
      execFileSync(
        process.execPath,
        [
          process.env.npm_execpath,
          'pack',
          '--ignore-scripts',
          '--dry-run=false',
          '--json',
          '--pack-destination',
          staging
        ],
        { cwd: packageRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }
      )
    );
    const filename = Array.isArray(packed) && packed.length === 1 ? packed[0]?.filename : undefined;

    if (
      typeof filename !== 'string' ||
      filename !== expectedFilename ||
      packed[0].name !== metadata.name ||
      packed[0].version !== metadata.version ||
      path.posix.basename(filename) !== filename ||
      path.win32.basename(filename) !== filename
    ) {
      throw Error('npm pack must report the expected archive filename: ' + expectedFilename);
    }

    const archive = path.join(staging, filename);
    const stat = fs.lstatSync(archive);

    if (!stat.isFile() || stat.size === 0) throw Error('Packed archive must be a nonempty regular file: ' + archive);
    const bytes = fs.readFileSync(archive);

    if (bytes.length !== packed[0].size) throw Error('Packed archive size differs from npm report');
    const integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64');

    if (integrity !== packed[0].integrity) throw Error('Packed archive integrity differs from npm report');
    // Stage on the same filesystem and replace only after npm produced a real archive.
    candidate = path.join(directory, filename);
    fs.renameSync(archive, candidate);
  } catch (error) {
    failed = true;
    failure = error;
  }

  try {
    fs.rmSync(staging, { recursive: true, force: true });
  } catch (cleanupError) {
    if (failed)
      throw new AggregateError([failure, cleanupError], 'Packing and staging cleanup failed at ' + staging, {
        cause: cleanupError
      });
    throw new Error('Candidate installed at ' + candidate + '; staging cleanup failed at ' + staging, {
      cause: cleanupError
    });
  }

  if (failed) throw failure;
  console.log('Packed release candidate: ' + candidate);

  return candidate;
}

module.exports = { packExisting };
if (require.main === module) {
  if (process.argv.length > 2) throw new Error('Usage: npm run pack:package');
  if (!process.env.npm_execpath) throw Error('Run npm run pack:package');
  execFileSync(process.execPath, [path.join(__dirname, 'build.js')], { cwd: root, stdio: 'inherit' });
  packExisting();
}
