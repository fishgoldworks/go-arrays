'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');

test('public packing builds once from a clean checkout and refreshes stale output', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-pack-test-'));

  try {
    for (const name of [
      'src',
      'scripts',
      'docs',
      'index.js',
      'index.d.ts',
      'index.d.mts',
      'README.md',
      'CHANGELOG.md',
      'LICENSE.md',
      'package.json'
    ])
      fs.cpSync(path.join(root, name), path.join(directory, name), { recursive: true });
    for (const stale of [false, true]) {
      const tarball = path.join(directory, 'artifacts/go-arrays-' + require('../package.json').version + '.tgz');

      if (stale) {
        fs.writeFileSync(path.join(directory, 'package/index.mjs'), 'stale output');
        fs.writeFileSync(tarball, 'stale candidate');
      }

      const result = spawnSync(process.execPath, ['scripts/pack-package.js'], {
        cwd: directory,
        encoding: 'utf8',
        timeout: 60000,
        env: {
          ...process.env,
          npm_config_dry_run: stale ? 'true' : 'false',
          NODE_PATH: [path.join(root, 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter)
        }
      });

      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stdout + result.stderr);
      assert.equal(
        (result.stdout.match(/Built and validated/g) || []).length,
        1,
        'Public packing must build exactly once'
      );
      assert.ok(
        fs.existsSync(path.join(directory, 'artifacts/go-arrays-' + require('../package.json').version + '.tgz'))
      );
      assert.notEqual(fs.readFileSync(path.join(directory, 'package/index.mjs'), 'utf8'), 'stale output');
      assert.doesNotThrow(
        () => require('node:zlib').gunzipSync(fs.readFileSync(tarball)),
        'Packing must replace a stale archive even with inherited dry-run'
      );
      if (stale) assert.ok(result.stdout.includes(tarball), 'Packing must report the concrete candidate path');
    }
  } finally {
    assert.equal(path.dirname(directory), path.resolve(os.tmpdir()));
    fs.rmSync(directory, { recursive: true, force: true, maxRetries: 3 });
  }
});

test('internal packing reuses verified output without another build', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-pack-existing-'));

  try {
    for (const name of [
      'src',
      'scripts',
      'docs',
      'index.js',
      'index.d.ts',
      'index.d.mts',
      'README.md',
      'CHANGELOG.md',
      'LICENSE.md',
      'package.json'
    ])
      fs.cpSync(path.join(root, name), path.join(directory, name), { recursive: true });
    const build = spawnSync(process.execPath, ['scripts/build.js'], {
      cwd: directory,
      encoding: 'utf8',
      timeout: 60000,
      env: {
        ...process.env,
        NODE_PATH: [path.join(root, 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter)
      }
    });

    assert.equal(build.status, 0, build.stdout + build.stderr);
    const before = fs.statSync(path.join(directory, 'package/index.mjs')).mtimeMs;
    const result = spawnSync(process.execPath, ['-e', "require('./scripts/pack-package').packExisting()"], {
      cwd: directory,
      encoding: 'utf8',
      timeout: 60000,
      env: {
        ...process.env,
        NODE_PATH: [path.join(root, 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter)
      }
    });

    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.equal(fs.statSync(path.join(directory, 'package/index.mjs')).mtimeMs, before);
    assert.doesNotMatch(result.stdout, /Built and validated/);
    const tarball = path.join(directory, 'artifacts/go-arrays-' + require('../package.json').version + '.tgz');
    const previousTarball = fs.readFileSync(tarball);

    fs.appendFileSync(path.join(directory, 'src/append.js'), '\n// Must require a rebuild.\n');
    const stale = spawnSync(process.execPath, ['-e', "require('./scripts/pack-package').packExisting()"], {
      cwd: directory,
      encoding: 'utf8',
      timeout: 60000,
      env: {
        ...process.env,
        NODE_PATH: [path.join(root, 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter)
      }
    });

    assert.ifError(stale.error);
    assert.notEqual(stale.status, 0, 'Internal packing must refuse stale output.');
    assert.match(stale.stderr, /ESM output is stale/);
    assert.deepEqual(fs.readFileSync(tarball), previousTarball, 'A rejected pack must not replace the candidate.');
  } finally {
    assert.equal(path.dirname(directory), path.resolve(os.tmpdir()));
    fs.rmSync(directory, { recursive: true, force: true, maxRetries: 3 });
  }
});

function installedFixture(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-installed-provenance-'));

  t.after(() => fs.rmSync(directory, { recursive: true, force: true, maxRetries: 3 }));
  for (const name of [
    'src',
    'scripts',
    'docs',
    'test',
    'index.js',
    'index.d.ts',
    'index.d.mts',
    'README.md',
    'CHANGELOG.md',
    'LICENSE.md',
    'package.json'
  ])
    fs.cpSync(path.join(root, name), path.join(directory, name), { recursive: true });
  // Use the pinned compiler without copying dependency trees into every fixture.
  fs.mkdirSync(path.join(directory, 'node_modules'));
  fs.symlinkSync(
    path.dirname(require.resolve('typescript/package.json')),
    path.join(directory, 'node_modules/typescript'),
    'junction'
  );
  const env = {
    ...process.env,
    NODE_PATH: [path.join(root, 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter)
  };

  delete env.NODE_TEST_CONTEXT;
  delete env.ARRAYS_TEST_ROOT;
  delete env.NODE_OPTIONS;
  const run = (script, args = []) =>
    spawnSync(process.execPath, [script, ...args], {
      cwd: directory,
      encoding: 'utf8',
      timeout: 120000,
      maxBuffer: 16 * 1024 * 1024,
      env
    });
  const packed = run('scripts/pack-package.js');

  assert.ifError(packed.error);
  assert.equal(packed.status, 0, packed.stdout + packed.stderr);

  return {
    directory,
    run,
    tarball: path.join(directory, 'artifacts/go-arrays-' + require('../package.json').version + '.tgz')
  };
}

test('installed-package verification rejects a stale artifact even when local output matches it', (t) => {
  const { directory, run, tarball } = installedFixture(t);

  // An ordinary source edit must invalidate byte-for-byte provenance, even when
  // the old consumer's behavioral tests still pass and the version is unchanged.
  fs.appendFileSync(path.join(directory, 'src/append.js'), '\n// Source changed after packaging.\n');
  const result = run('scripts/test-package.js', ['--tarball', tarball]);

  assert.ifError(result.error);
  assert.notEqual(result.status, 0, 'A stale artifact was certified against stale package/ bytes.');
  assert.match(result.stderr, /Installed bytes differ from current source/);
});

test('private-root pack guard rejects packing without changing the consumer candidate', (t) => {
  const { directory, tarball } = installedFixture(t);
  const previous = fs.readFileSync(tarball);
  const result = spawnSync(process.execPath, [process.env.npm_execpath, 'pack', '--offline', '--no-audit'], {
    cwd: directory,
    encoding: 'utf8',
    timeout: 30000,
    env: {
      ...process.env,
      NODE_PATH: [path.join(root, 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter)
    }
  });

  assert.ifError(result.error);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr + result.stdout, /The repository is private/);
  assert.equal(
    fs.readdirSync(directory).some((file) => file.endsWith('.tgz')),
    false
  );
  assert.deepEqual(fs.readFileSync(tarball), previous);
});

for (const mode of ['missing', 'partial', 'wrong-name', 'truncated', 'corrupted']) {
  test('packing preserves the candidate when npm output is ' + mode, (t) => {
    const { directory, run, tarball } = installedFixture(t);
    const previous = fs.readFileSync(tarball);
    const fake = path.join(directory, 'fake-npm.cjs');
    const probe = path.join(directory, 'pack-probe.cjs');

    fs.writeFileSync(
      fake,
      [
        "const fs = require('node:fs');",
        "const path = require('node:path');",
        "const crypto = require('node:crypto');",
        "const metadata = require('./package.json');",
        "let filename = 'go-arrays-' + metadata.version + '.tgz';",
        "const previous = fs.readFileSync(path.join(__dirname, 'artifacts', filename));",
        "const destination = process.argv[process.argv.indexOf('--pack-destination') + 1];",
        'const mode = process.env.PACK_PROBE_MODE;',
        "if (mode === 'partial') {",
        "  fs.writeFileSync(path.join(destination, filename), 'partial candidate');",
        "  console.error('Injected npm pack failure');",
        '  process.exit(7);',
        '}',
        "if (mode === 'wrong-name') filename = 'wrong-0.0.1.tgz';",
        "if (mode !== 'missing') {",
        "  const bytes = mode === 'truncated' ? previous.subarray(0, 5) : Buffer.from(previous);",
        "  if (mode === 'corrupted') bytes[0] ^= 1;",
        '  fs.writeFileSync(path.join(destination, filename), bytes);',
        '}',
        "console.log(JSON.stringify([{name:metadata.name,version:metadata.version,filename,size:previous.length,integrity:'sha512-'+crypto.createHash('sha512').update(previous).digest('base64')}]));"
      ].join('\n')
    );
    fs.writeFileSync(
      probe,
      [
        "process.env.npm_execpath = require('node:path').join(__dirname, 'fake-npm.cjs');",
        'process.env.PACK_PROBE_MODE = process.argv[2];',
        "require('./scripts/pack-package').packExisting();"
      ].join('\n')
    );
    const result = run(probe, [mode]);

    assert.ifError(result.error);
    assert.notEqual(result.status, 0, 'Packing must reject missing or incomplete npm output');
    const diagnostic = {
      missing: /ENOENT|regular file/,
      partial: /Injected npm pack failure/,
      'wrong-name': /expected archive filename/,
      truncated: /archive size/,
      corrupted: /archive integrity/
    }[mode];

    assert.match(result.stderr, diagnostic);
    assert.equal(fs.existsSync(path.join(directory, 'artifacts/wrong-0.0.1.tgz')), false);
    assert.ok(fs.readFileSync(tarball).equals(previous), 'A failed pack must preserve the previous candidate');
    assert.deepEqual(
      fs.readdirSync(path.join(directory, 'artifacts')).filter((name) => name.startsWith('.pack-')),
      []
    );
  });
}
