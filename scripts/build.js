'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { generatePackage: generate } = require('./package-layout');
const root = path.resolve(__dirname, '..');

function replaceDistribution(staging) {
  const previous = staging + '-previous';
  const saved = [];
  const installed = [];

  fs.mkdirSync(previous);
  try {
    for (const name of ['package']) {
      const destination = path.join(root, name);

      if (fs.existsSync(destination)) {
        fs.renameSync(destination, path.join(previous, name));
        saved.push(name);
      }

      fs.renameSync(staging, destination);
      installed.push(name);
    }
  } catch (error) {
    const failures = [];

    for (const name of installed.reverse()) {
      try {
        fs.rmSync(path.join(root, name), { recursive: true, force: true });
      } catch (failure) {
        failures.push(failure);
      }
    }

    for (const name of saved.reverse()) {
      try {
        fs.renameSync(path.join(previous, name), path.join(root, name));
      } catch (failure) {
        failures.push(failure);
      }
    }

    if (failures.length) {
      throw new AggregateError(
        [error, ...failures],
        'Build replacement and rollback failed; previous output retained at ' + previous,
        { cause: error }
      );
    }

    try {
      fs.rmSync(previous, { recursive: true, force: true });
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], String(error) + '; cleanup also failed at ' + previous, {
        cause: cleanupError
      });
    }

    throw error;
  }

  fs.rmSync(previous, { recursive: true, force: true });
}

function main() {
  if (process.argv.length > 2) throw new Error('Usage: node scripts/build.js');
  const staging = fs.mkdtempSync(path.join(root, '.go-arrays-build-'));
  let buildError;
  let failed = false;

  try {
    require('./docs').generate(root);
    const outputs = generate();

    for (const [relative, source] of outputs) {
      const file = path.join(staging, relative);

      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, source);
    }

    const smoke = spawnSync(
      process.execPath,
      ['--experimental-vm-modules', path.join(__dirname, 'test-esm-context.js'), staging],
      { encoding: 'utf8', timeout: 30_000 }
    );

    if (smoke.error) throw smoke.error;
    if (smoke.status !== 0) throw new Error('Generated ESM validation failed:\n' + smoke.stdout + smoke.stderr);
    replaceDistribution(staging);
    console.log(`Built and validated ${outputs.size} consumer package files.`);
  } catch (error) {
    failed = true;
    buildError = error;
  }

  try {
    fs.rmSync(staging, { recursive: true, force: true });
  } catch (cleanupError) {
    if (failed)
      throw new AggregateError([buildError, cleanupError], String(buildError) + '; cleanup also failed at ' + staging, {
        cause: cleanupError
      });
    throw cleanupError;
  }

  if (failed) throw buildError;
}

main();
