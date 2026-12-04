'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const before = Object.getOwnPropertyNames(global);
const A = require('go-arrays');

assert.deepStrictEqual(Object.getOwnPropertyNames(global), before, 'No global polyfills');
assert.ok(
  fs
    .realpathSync(require.resolve('go-arrays'))
    .indexOf(fs.realpathSync(path.resolve(__dirname, '../node_modules')) + path.sep) === 0
);
assert.strictEqual(require('go-arrays/index.js'), A);
for (const name of Object.keys(A))
  for (const suffix of [name, name + '.js', 'src/' + name, 'src/' + name + '.js']) {
    assert.strictEqual(require('go-arrays/' + suffix), A[name]);
  }

require('./behavior')(A);
const registry = Object.getOwnPropertyDescriptor(global, Symbol.for('go-arrays.literal.registry.v1'));

assert.strictEqual(registry.enumerable, false);
assert.strictEqual(registry.configurable, false);
const leaf = require.resolve('go-arrays/literal');
const internal = path.join(path.dirname(require.resolve('go-arrays')), 'src/internal/literal.js');

delete require.cache[leaf];
delete require.cache[internal];
const other = require(internal);
const value = [1];

assert.strictEqual(A.find([value], other.literal(value)), value);
console.log(process.version + ': CommonJS root, legacy subpaths and array behavior consumer contracts passed');
