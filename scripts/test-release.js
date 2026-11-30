'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function verify(args, calls, failure, replaceAt) {
  let candidateBytes = Buffer.from('original candidate');

  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'verify.js'), 'utf8'), {
    process: { argv: ['node', 'verify.js', ...args], env: { npm_execpath: 'npm-cli.js' }, execPath: 'node' },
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
        return { readFileSync: () => candidateBytes };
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
          execFileSync(_node, argv) {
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

    assert.deepEqual(consumer.slice(2), ['--', '--tarball', path.join('/fixture', 'artifacts', 'go-arrays-1.2.3.tgz')]);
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
