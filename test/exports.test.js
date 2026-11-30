'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = process.env.ARRAYS_TEST_ROOT || path.resolve(__dirname, '../package');
const cjs = require(path.join(root, 'index.js'));

test('ESM default and named exports expose the same public API as CommonJS', async () => {
  const module = await import(pathToFileURL(path.join(root, 'index.mjs')).href);

  assert.equal(Object.keys(module).length, 61);
  assert.deepEqual(Object.keys(module.default).sort(), Object.keys(cjs).sort());
  for (const name of Object.keys(cjs)) {
    assert.equal(typeof module[name], 'function');
    assert.equal(module[name], module.default[name]);
  }
});
test('all CommonJS public functions have expected names and import independently', () => {
  for (const [name, fn] of Object.entries(cjs)) {
    assert.equal(fn.name, name);
    assert.equal(require(path.join(root, 'src', name + '.js')), fn);
  }
});
