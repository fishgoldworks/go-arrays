'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function verify(args, calls, failure, replaceAt, environment = {}, fixture = {}) {
  let candidateBytes = Buffer.from('original candidate');

  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'verify.js'), 'utf8'), {
    process: {
      argv: ['node', 'verify.js', ...args],
      env: { npm_execpath: 'npm-cli.js', ...environment },
      execPath: 'node'
    },
    require(name) {
      if (name === 'node:path') {
        return path;
      }

      if (name === 'node:assert/strict') {
        return assert;
      }

      if (name === 'node:crypto') {
        return require('node:crypto');
      }

      if (name === 'node:fs') {
        return {
          existsSync: () => true,
          realpathSync(file) {
            return fixture.archiveRealPath && path.basename(file) === 'release.tgz'
              ? fixture.archiveRealPath
              : path.resolve(file);
          },
          statSync() {
            if (fixture.missing) throw Error('ENOENT: supplied archive');

            return { isFile: () => !fixture.directory };
          },
          readFileSync: () => candidateBytes,
          writeFileSync(file, bytes) {
            calls.push(['checksum', file, bytes]);
          }
        };
      }

      if (name === './run-node-tests') {
        return require('./run-node-tests');
      }

      if (name === './package-layout') {
        return { root: '/fixture' };
      }

      if (name === '../package.json') {
        return { name: 'go-arrays', version: '1.2.3' };
      }

      if (name === './pack-package') {
        return {
          packExisting() {
            calls.push(['pack']);
          }
        };
      }

      if (name === 'node:child_process') {
        return {
          execFileSync(_node, argv, options) {
            if (environment.NODE_TEST_CONTEXT) assert.equal(options.env.NODE_TEST_CONTEXT, undefined);
            calls.push(Array.from(argv).slice(1));
            if (argv.includes(failure)) throw Error('Injected stage failure');
            if (argv.includes(replaceAt)) candidateBytes = Buffer.from('replacement candidate');
          }
        };
      }

      throw Error('Unexpected dependency ' + name);
    }
  });
}

test('verifier rejects unknown or duplicate options before running checks', () => {
  for (const args of [['--typo'], ['--all', '--typo'], ['--all', '--all']]) {
    const calls = [];

    assert.throws(() => verify(args, calls), /Usage/);
    assert.deepEqual(calls, []);
  }
});
test('full verification forwards one packed candidate to consumers and browsers', () => {
  for (const all of [false, true]) {
    const calls = [];

    verify(all ? ['--all'] : [], calls);
    assert.equal(calls.filter((c) => c[0] === 'pack').length, 1);
    assert.equal(calls.filter((c) => c[1] === 'build').length, 1);
    const consumer = calls.find((c) => c[1] === 'test:package');

    assert.deepEqual(consumer.slice(2), [
      '--if-present=false',
      '--',
      '--tarball',
      path.join('/fixture', 'artifacts', 'go-arrays-1.2.3.tgz')
    ]);
    const browser = calls.find((c) => c[1] === 'test:browser');

    if (all) assert.deepEqual(browser.slice(2), consumer.slice(2));
    else assert.equal(browser, undefined);
    assert.ok(calls.findIndex((c) => c[0] === 'pack') < calls.indexOf(consumer));
  }
});
test('a failed required stage prevents packing or later browser execution', () => {
  for (const stage of ['lint', 'build', 'coverage', 'test:types', 'test:package']) {
    const calls = [];

    assert.throws(() => verify(['--all'], calls, stage), /Injected stage failure/);
    assert.equal(
      calls.some((c) => c[1] === 'test:browser'),
      false
    );
    if (stage !== 'test:package')
      assert.equal(
        calls.some((c) => c[0] === 'pack'),
        false
      );
  }
});

test('real npm fails missing or unsuccessful verification scripts despite inherited if-present', (t) => {
  const os = require('node:os');
  const { spawnSync } = require('node:child_process');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-required-scripts-'));
  const scripts = path.join(directory, 'scripts');
  const tarball = path.join(directory, 'retained.tgz');
  const sidecar = tarball + '.sha256';
  const npm = process.env.npm_execpath;

  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  assert.ok(npm, 'Run release tests through npm');
  fs.mkdirSync(scripts);
  for (const file of ['verify.js', 'run-node-tests.js'])
    fs.copyFileSync(path.join(__dirname, file), path.join(scripts, file));
  fs.writeFileSync(path.join(scripts, 'package-layout.js'), 'exports.root = require("node:path").dirname(__dirname);');
  fs.writeFileSync(
    path.join(directory, 'gate-fixture.cjs'),
    'if (process.argv.includes("fail")) { console.error("Stage failure control"); process.exitCode = 7; }'
  );
  fs.writeFileSync(tarball, 'retained bytes');
  fs.writeFileSync(sidecar, 'existing checksum');
  const metadata = require('../package.json');
  const healthyScripts = Object.fromEntries(
    Object.keys(metadata.scripts).map((name) => [name, 'node gate-fixture.cjs'])
  );

  for (const [name, value] of [
    ['lint', undefined],
    ['test:types', undefined],
    ['lint', 'node gate-fixture.cjs fail']
  ]) {
    const configured = { ...healthyScripts, [name]: value };

    fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ ...metadata, scripts: configured }));
    const result = spawnSync(process.execPath, ['scripts/verify.js', '--tarball', tarball], {
      cwd: directory,
      env: { ...process.env, npm_execpath: npm, npm_config_if_present: 'true' },
      encoding: 'utf8',
      timeout: 15000
    });

    assert.ifError(result.error);
    assert.notEqual(result.status, 0, result.stdout + result.stderr);
    assert.ok(result.stderr.includes(value ? 'Stage failure control' : 'Missing script: "' + name + '"'));
    assert.doesNotMatch(result.stdout, /Verified candidate/);
    assert.equal(fs.readFileSync(tarball, 'utf8'), 'retained bytes');
    assert.equal(fs.readFileSync(sidecar, 'utf8'), 'existing checksum');
  }
});

test('browser examples reject wrong-version downloads and script URLs', (t) => {
  const os = require('node:os');
  const { readBrowserFixture } = require('./browser-fixture.cjs');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-browser-fixture-'));

  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.mkdirSync(path.join(directory, 'dist'));
  fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ name: 'go-arrays', version: '1.2.3' }));
  for (const filename of ['go-arrays.js', 'go-arrays.min.js'])
    fs.writeFileSync(path.join(directory, 'dist', filename), 'candidate');
  const prefix = 'https://cdn.jsdelivr.net/npm/go-arrays@1.2.3/';
  const fence = String.fromCharCode(96).repeat(3);
  const good =
    '[Readable bundle](' +
    prefix +
    'dist/go-arrays.js)\n[Minified bundle](' +
    prefix +
    'dist/go-arrays.min.js)\n<!-- browser-example -->\n' +
    fence +
    'html\n<script src="' +
    prefix +
    'dist/go-arrays.min.js"></script>\n' +
    fence;
  const file = path.join(directory, 'README.md');

  fs.writeFileSync(file, good);
  const fixture = readBrowserFixture(directory);

  assert.equal(fixture.cdnPrefix, prefix);
  assert.equal(fixture.scripts.size, 2);
  fs.writeFileSync(
    file,
    good.replace('<!-- browser-example -->', '<!-- browser-example -->\n<!-- prettier-ignore -->')
  );
  assert.equal(readBrowserFixture(directory).example, fixture.example);
  for (const invalid of [
    good.replace('@1.2.3', '@0.0.1'),
    good.replace('src="' + prefix, 'src="https://example.com/'),
    good.replaceAll('@1.2.3', '@latest')
  ]) {
    fs.writeFileSync(file, invalid);
    assert.throws(() => readBrowserFixture(directory), /candidate/);
  }

  fs.writeFileSync(file, good);
  fs.unlinkSync(path.join(directory, 'dist/go-arrays.js'));
  assert.throws(() => readBrowserFixture(directory), /ENOENT/);
});
test('Git, lint and formatting exclude temporary folders at every depth', async () => {
  const { ESLint } = require('eslint');
  const prettier = require('prettier');
  const { execFileSync } = require('node:child_process');
  const root = path.resolve(__dirname, '..');
  const eslint = new ESLint({ cwd: root });

  for (const relative of [
    'temp/probe.js',
    '.tmp/probe.js',
    'src/temp/probe.js',
    'src/internal/.tmp/probe.js',
    'test/types/temp/probe.cts'
  ]) {
    const file = path.join(root, relative);

    assert.equal(await eslint.isPathIgnored(file), true, relative);
    const info = await prettier.getFileInfo(file, {
      ignorePath: [path.join(root, '.gitignore'), path.join(root, '.prettierignore')]
    });

    assert.equal(info.ignored, true, relative);
    assert.ok(execFileSync('git', ['check-ignore', '--no-index', relative], { cwd: root, encoding: 'utf8' }).trim());
  }

  assert.equal(await eslint.isPathIgnored(path.join(root, 'src/append.js')), false);
  assert.equal(
    (
      await prettier.getFileInfo(path.join(root, 'scripts/README.template.md'), {
        ignorePath: [path.join(root, '.prettierignore')]
      })
    ).ignored,
    false
  );
});

test('verification rejects a candidate replaced between release stages', () => {
  for (const stage of ['test:package', 'test:mutations', 'test:esm-context', 'test:mutations:types', 'test:browser']) {
    const calls = [];

    assert.throws(() => verify(['--all'], calls, undefined, stage), /Candidate changed during verification/);
    if (stage !== 'test:browser') {
      assert.equal(
        calls.some((call) => call[1] === 'test:browser'),
        false,
        stage
      );
    }
  }
});

test('package verification rejects runtime-only and malformed options before installation', () => {
  const source = fs.readFileSync(path.join(__dirname, 'test-package.js'), 'utf8');

  for (const args of [
    ['--node', 'unused-node'],
    ['--esm'],
    ['--tarball'],
    ['--tarball', '--esm'],
    ['--tarball', 'one.tgz', '--tarball', 'two.tgz']
  ]) {
    let installationStarted = false;

    assert.throws(
      () =>
        vm.runInNewContext(source, {
          __dirname,
          process: {
            argv: ['node', 'test-package.js', ...args],
            env: { npm_execpath: 'npm-cli.js' },
            execPath: process.execPath
          },
          require(name) {
            if (name === 'node:fs') {
              return {
                ...fs,
                mkdtempSync() {
                  installationStarted = true;
                  throw Error('Installation reached');
                }
              };
            }

            return require(name.startsWith('.') ? path.join(__dirname, name) : name);
          }
        }),
      /Usage: npm run test:package/
    );
    assert.equal(installationStarted, false, args.join(' '));
  }
});

test('verifier records the digest only after successful completion', () => {
  const calls = [];

  verify([], calls);
  const checksum = calls.find((call) => call[0] === 'checksum');
  const digest = require('node:crypto').createHash('sha256').update('original candidate').digest('hex');

  assert.deepEqual(checksum, [
    'checksum',
    path.join('/fixture', 'artifacts', 'go-arrays-1.2.3.tgz.sha256'),
    digest + '  go-arrays-1.2.3.tgz\n'
  ]);
  assert.equal(calls.at(-1), checksum);
  const failed = [];

  assert.throws(() => verify([], failed, 'test:package'), /Injected stage failure/);
  assert.equal(
    failed.some((call) => call[0] === 'checksum'),
    false
  );
});

test('verifier launches independent gates despite inherited test context', () => {
  assert.doesNotThrow(() => verify([], [], undefined, undefined, { NODE_TEST_CONTEXT: 'child-v8' }));
});

test('CI uploads the exact checksum record and checks it before both downstream consumers', () => {
  const workflow = fs.readFileSync(path.join(__dirname, '../.github/workflows/ci.yml'), 'utf8');
  const filename = require('../package.json').name + '-' + require('../package.json').version + '.tgz';
  const digest = 'sha256sum ' + filename + ' | diff -u ' + filename + '.sha256 -';

  assert.ok(workflow.includes('artifacts/' + filename + '\n'));
  assert.ok(workflow.includes('artifacts/' + filename + '.sha256\n'));
  assert.equal(workflow.includes('path: artifacts/*.tgz'), false);
  const runtime = workflow.slice(
    workflow.indexOf('  consumer-runtime:'),
    workflow.indexOf('  typescript-compatibility:')
  );
  const types = workflow.slice(workflow.indexOf('  typescript-compatibility:'));

  for (const [job, consumer] of [
    [runtime, 'npm run test:runtime'],
    [types, 'npm install --prefix "$RUNNER_TEMP/type-consumer"']
  ]) {
    assert.ok(job.includes('working-directory: artifacts\n        shell: bash\n        run: ' + digest));
    assert.ok(job.indexOf(digest) < job.indexOf(consumer));
    assert.ok(job.includes('artifacts/' + filename));
  }

  assert.equal(types.includes('artifacts/*.tgz'), false);
});

test('verification consumes a retained archive without repacking it', () => {
  for (const args of [
    ['--tarball', '/retained/release.tgz'],
    ['--all', '--tarball', '/retained/release.tgz'],
    ['--tarball', '/retained/release.tgz', '--all']
  ]) {
    const calls = [];

    verify(args, calls);
    assert.equal(
      calls.some((call) => call[0] === 'pack'),
      false
    );
    assert.equal(calls.filter((call) => call[1] === 'build').length, 1);
    const consumer = calls.find((call) => call[1] === 'test:package');

    assert.equal(consumer.at(-1), path.resolve('/retained/release.tgz'));
    const browser = calls.find((call) => call[1] === 'test:browser');

    assert.equal(Boolean(browser), args.includes('--all'));
    if (browser) assert.equal(browser.at(-1), consumer.at(-1));
    assert.equal(calls.find((call) => call[0] === 'checksum')[1], path.resolve('/retained/release.tgz') + '.sha256');
  }
});

test('retained verification rejects missing and non-file archives before running checks', () => {
  for (const fixture of [{ missing: true }, { directory: true }]) {
    const calls = [];

    assert.throws(
      () => verify(['--tarball', '/retained/missing.tgz'], calls, undefined, undefined, {}, fixture),
      /ENOENT|must be a file/
    );
    assert.deepEqual(calls, []);
  }

  for (const args of [['--tarball'], ['--tarball', '--all'], ['--tarball', 'one', '--tarball', 'two']]) {
    assert.throws(() => verify(args, []), /Usage/);
  }
});

test('retained archive changes and failed consumer validation never substitute another candidate', () => {
  for (const stage of ['build', 'test:package', 'test:browser']) {
    const calls = [];

    assert.throws(
      () => verify(['--all', '--tarball', '/retained/release.tgz'], calls, undefined, stage),
      /Candidate changed/
    );
    assert.equal(
      calls.some((call) => call[0] === 'pack' || call[0] === 'checksum'),
      false
    );
  }

  const calls = [];

  assert.throws(
    () => verify(['--all', '--tarball', '/retained/invalid.tgz'], calls, 'test:package'),
    /Injected stage failure/
  );
  assert.equal(
    calls.some((call) => call[0] === 'pack' || call[0] === 'checksum' || call[1] === 'test:browser'),
    false
  );
});

test('retained verification protects archives inside generated output, including symlinks', () => {
  for (const [tarball, fixture] of [
    [path.join('/fixture', 'package', 'release.tgz'), {}],
    ['/retained/release.tgz', { archiveRealPath: path.resolve('/fixture/package/release.tgz') }],
    [path.join('/fixture/package/release.tgz'), { archiveRealPath: path.resolve('/retained/release.tgz') }]
  ]) {
    const calls = [];

    assert.throws(
      () => verify(['--tarball', tarball], calls, undefined, undefined, {}, fixture),
      /outside generated package/
    );
    assert.deepEqual(calls, []);
  }
});
