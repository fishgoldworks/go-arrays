'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

test('unique structurally compares nested arrays and plain records', () => {
  const first = { id: 1, tags: ['a'] };

  assert.deepEqual(A.unique([first, { tags: ['a'], id: 1 }, { id: 2 }]), [first, { id: 2 }]);
  assert.equal(A.unique([NaN, NaN, -0, 0]).length, 2);
});
test('unique distinguishes holes, symbol keys and prototypes', () => {
  const key = Symbol('key');

  assert.equal(A.unique([[,], [undefined]]).length, 2);
  assert.equal(A.unique([{ [key]: 1 }, { [key]: 2 }]).length, 2);
  assert.equal(A.unique([Object.create(null), {}]).length, 2);
});
test('unique handles cycles and preserves graph alias topology', () => {
  const x = { id: 1 };

  x.self = x;
  const y = { id: 1 };

  y.self = y;
  const z = { id: 2 };

  z.self = z;
  assert.deepEqual(A.unique([x, y, z]), [x, z]);
  const shared = {};

  assert.equal(
    A.unique([
      { a: shared, b: shared },
      { a: {}, b: {} }
    ]).length,
    2
  );
});
test('unique supports Date and RegExp values without merging opaque objects', () => {
  assert.equal(A.unique([new Date(1), new Date(1), new Date(2)]).length, 2);
  assert.equal(A.unique([/x/g, /x/g, /x/i]).length, 2);
  assert.equal(A.unique([new Map(), new Map()]).length, 2);
  const fn = () => {};

  assert.deepEqual(A.unique([fn, fn]), [fn]);
});
test('unique accepts a custom comparator for domain-specific identity', () => {
  const first = { id: 1, name: 'first' };

  assert.deepEqual(
    A.unique([first, { id: 1, name: 'second' }], (a, b) => a.id === b.id),
    [first]
  );
  assert.throws(() => A.unique([], 1), TypeError);
});
test('unique handles deep data without recursive call-stack overflow', () => {
  let x = {},
    y = {};

  for (let i = 0; i < 15_000; i++) {
    x = { child: x };
    y = { child: y };
  }

  assert.equal(A.unique([x, y]).length, 1);
});

test('getEach reads own dot/bracket paths and returns a default for missing values', () => {
  const input = [{ items: [{ name: 'one' }] }, {}, null, { items: [{ name: null }] }];

  assert.deepEqual(A.getEach(input, 'items[0].name', 'missing'), ['one', 'missing', 'missing', null]);
});
test('property key arrays support literal punctuation, symbols and empty keys', () => {
  const key = Symbol('key');
  const input = [{ 'a.b': { [key]: 1 }, '': 2 }];

  assert.deepEqual(A.getEach(input, ['a.b', key]), [1]);
  assert.deepEqual(A.getEach(input, ''), [2]);
  A.setEach(input, ['a.b', key], 3);
  assert.deepEqual(A.getEach(input, ['a.b', key]), [3]);
});
test('setEach creates missing own containers and returns the input array', () => {
  const input = [{}, {}];

  assert.equal(A.setEach(input, 'items[0].name', 'one'), input);
  assert.deepEqual(input, [{ items: [{ name: 'one' }] }, { items: [{ name: 'one' }] }]);
  assert.notEqual(input[0].items, input[1].items);
});
test('property paths do not traverse inherited containers', () => {
  const proto = { child: { value: 1 } };
  const item = Object.create(proto);

  assert.deepEqual(A.getEach([item], 'child.value', 'missing'), ['missing']);
  A.setEach([item], 'child.value', 2);
  assert.equal(proto.child.value, 1);
  assert.equal(item.child.value, 2);
  assert.equal(Object.hasOwn(item, 'child'), true);
});
for (const path of ['__proto__.polluted', 'constructor.prototype.polluted', ['x', 'prototype', 'polluted']]) {
  test(`unsafe property path rejected: ${String(path)}`, () => {
    const input = [{}];

    assert.throws(() => A.setEach(input, path, true), TypeError);
    assert.deepEqual(input, [{}]);
    assert.equal({}.polluted, undefined);
  });
}

for (const path of ['a..b', 'a[', 'a[-1]', 'a[foo]', 'a]', [], [null], null]) {
  test(`invalid property path rejected: ${String(path)}`, () => assert.throws(() => A.getEach([], path)));
}

test('setEach rejects primitive intermediate values rather than losing data', () => {
  const input = [{ child: 2 }];

  assert.throws(() => A.setEach(input, 'child.name', 'x'), TypeError);
  assert.deepEqual(input, [{ child: 2 }]);
});
test('setEach cannot mutate a standard prototype passed as data', () => {
  assert.throws(() => A.setEach([{ child: Object.prototype }], 'child.polluted', true), TypeError);
  assert.equal({}.polluted, undefined);
});
test('setEach stores function values without invoking them', () => {
  const fn = () => {
    throw new Error('not a callback');
  };

  const input = [{}];

  A.setEach(input, 'fn', fn);
  assert.equal(input[0].fn, fn);
});
