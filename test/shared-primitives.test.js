'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

// These are sparse arrays with at most one stored element, not multi-gigabyte
// fixtures. Keep checks positional: deep comparison/iteration would scan holes.
const MAX_LENGTH = 0xffffffff;
const mutations = {
  append: (array, value) => A.append(array, value),
  appendAll: (array, value) => A.appendAll(array, [value]),
  insert: (array, value) => A.insert(array, MAX_LENGTH - 1, value),
  insertAll: (array, value) => A.insertAll(array, MAX_LENGTH - 1, [value])
};
const noOps = {
  append: (array) => A.append(array),
  appendAll: (array) => A.appendAll(array, []),
  insert: (array) => A.insert(array, MAX_LENGTH),
  insertAll: (array) => A.insertAll(array, MAX_LENGTH, [])
};

for (const [name, mutate] of Object.entries(mutations)) {
  test(`shared primitives: ${name} accepts the final legal array slot`, () => {
    const array = [];

    array.length = MAX_LENGTH - 1;
    const value = { id: name };
    let result;

    assert.doesNotThrow(() => {
      result = mutate(array, value);
    });
    assert.equal(result, array);
    assert.equal(array.length, MAX_LENGTH);
    assert.equal(array[MAX_LENGTH - 1], value);
    assert.deepEqual(Object.keys(array), [String(MAX_LENGTH - 1)]);
    assert.equal(Object.hasOwn(array, String(MAX_LENGTH)), false);
  });
  test(`shared primitives: ${name} accepts zero additions at maximum length`, () => {
    const array = [];

    array.length = MAX_LENGTH;
    let result;

    assert.doesNotThrow(() => {
      result = noOps[name](array);
    });
    assert.equal(result, array);
    assert.equal(array.length, MAX_LENGTH);
    assert.deepEqual(Object.keys(array), []);
  });
}

// A sparse array-like lets the public operations exercise the full legal bound
// without allocating a large result. Trap budgets guard against a broken clamp.
function sparseBoundsSource() {
  const first = { id: 'first' };
  const last = { id: 'last' };
  let operations = 0;
  const source = new Proxy(
    { 0: first, [MAX_LENGTH - 1]: last, length: MAX_LENGTH },
    {
      get(target, key, receiver) {
        assert.ok(++operations <= 30, 'bounded fixture was scanned beyond its selected positions');

        return Reflect.get(target, key, receiver);
      },
      has(target, key) {
        assert.ok(++operations <= 30, 'bounded fixture was scanned beyond its selected positions');

        return Reflect.has(target, key);
      }
    }
  );

  return { source, first, last };
}

test('shared primitives: forward boundaries preserve indexes above signed 32-bit range', () => {
  const { source, last } = sparseBoundsSource();

  assert.deepEqual(A.copy(source, MAX_LENGTH - 1, MAX_LENGTH), [last]);
  assert.equal(A.indexOf(source, last, -1), MAX_LENGTH - 1);
  assert.equal(A.indexOf(source, last, MAX_LENGTH), -1);
  assert.equal(A.indexOf(source, last, Number.MAX_SAFE_INTEGER), -1);
});

test('shared primitives: reverse boundaries preserve indexes above signed 32-bit range', () => {
  const { source, last } = sparseBoundsSource();

  assert.equal(A.lastIndexOf(source, last, Number.MAX_SAFE_INTEGER), MAX_LENGTH - 1);
  assert.equal(A.lastIndexOf(source, last, MAX_LENGTH), MAX_LENGTH - 1);
  assert.equal(A.lastIndexOf(source, last, -1), MAX_LENGTH - 1);
});

test('shared primitives: large negative boundaries clamp without integer truncation', () => {
  const { source, first } = sparseBoundsSource();

  assert.deepEqual(A.copy(source, -Number.MAX_SAFE_INTEGER, 1), [first]);
  assert.equal(A.lastIndexOf(source, first, -MAX_LENGTH), 0);
  assert.equal(A.lastIndexOf(source, first, -MAX_LENGTH - 1), -1);
  assert.equal(A.lastIndexOf(source, first, -Number.MAX_SAFE_INTEGER), -1);
});
