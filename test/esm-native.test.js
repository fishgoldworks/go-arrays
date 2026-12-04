'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const root = process.env.ARRAYS_TEST_ROOT || path.resolve(__dirname, '../package');

function child(code) {
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', code], {
    encoding: 'utf8',
    timeout: 10_000
  });

  assert.equal(result.status, 0, result.stderr || result.stdout);
}

test('native ESM imports do not load any CommonJS implementation', () => {
  const url = pathToFileURL(path.join(root, 'index.mjs')).href;

  child(`import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    import { orderBy, groupBy } from ${JSON.stringify(url)};
    assert.deepEqual(orderBy([2,1],[{select:x=>x}]), [1,2]);
    assert.equal(groupBy([1,1],x=>x).get(1).length,2);
    const require = createRequire(import.meta.url);
    assert.equal(Object.keys(require.cache).filter(file => file.startsWith(${JSON.stringify(root + path.sep)})).length, 0);
  `);
});

test('every native ESM leaf is independently available with the same export name', async () => {
  const esm = await import(pathToFileURL(path.join(root, 'index.mjs')).href);

  for (const [name, fn] of Object.entries(esm.default)) {
    const module = await import(pathToFileURL(path.join(root, 'esm', name + '.mjs')).href);

    assert.equal(module.default, fn);
    assert.equal(module[name], fn);
    assert.equal(fn.name, name);
  }
});

test('native ESM modules form a self-contained relative-import graph', () => {
  const seen = new Set();

  function visit(file) {
    if (seen.has(file)) {
      return;
    }

    seen.add(file);
    const source = fs.readFileSync(file, 'utf8');

    assert.ok(!/\brequire\s*\(|\bmodule\.exports\b/.test(source), file);
    for (const match of source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) {
      assert.ok(match[1].startsWith('.'), `External runtime import: ${match[1]}`);
      assert.ok(match[1].endsWith('.mjs'), `Non-ESM dependency: ${match[1]}`);
      visit(path.resolve(path.dirname(file), match[1]));
    }
  }

  visit(path.join(root, 'index.mjs'));
  assert.ok(seen.size >= 61);
});

test('literal wrappers interoperate in both directions across CJS and native ESM', async () => {
  const cjs = require(path.join(root, 'index.js'));
  const esm = (await import(pathToFileURL(path.join(root, 'index.mjs')).href)).default;
  const value = [1];

  assert.deepEqual(cjs.findAll([value], esm.literal(value)), [value]);
  assert.deepEqual(esm.findAll([value], cjs.literal(value)), [value]);
});

test('literal wrappers interoperate with a separately installed native ESM copy', async () => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-esm-copy-'));

  try {
    fs.cpSync(path.join(root, 'esm'), path.join(temporary, 'esm'), { recursive: true });
    fs.copyFileSync(path.join(root, 'index.mjs'), path.join(temporary, 'index.mjs'));
    const cjs = require(path.join(root, 'index.js'));
    const other = (await import(pathToFileURL(path.join(temporary, 'index.mjs')).href)).default;
    const data = () => {
      throw new Error('data invoked');
    };

    assert.deepEqual(cjs.findAll([data], other.literal(data)), [data]);
    assert.deepEqual(other.findAll([data], cjs.literal(data)), [data]);
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
});
