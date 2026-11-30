'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

test('literal is an exported function', () => assert.equal(typeof A.literal, 'function'));
test('literal wrappers are frozen and preserve value identity without freezing the value', () => {
  const value = {};
  const wrapped = A.literal(value);

  assert.equal(wrapped.value, value);
  assert.ok(Object.isFrozen(wrapped));
  assert.equal(Object.isFrozen(value), false);
  assert.throws(() => {
    wrapped.value = 1;
  }, TypeError);
});
for (const name of ['find', 'findLast', 'search', 'searchLast', 'findIndex', 'findLastIndex', 'count']) {
  test(`${name} matches wrapped function data without invoking it`, () => {
    const fn = () => {
      throw new Error('data was invoked');
    };

    const expected = {
      find: fn,
      findLast: fn,
      search: { value: fn, index: 0 },
      searchLast: { value: fn, index: 2 },
      findIndex: 0,
      findLastIndex: 2,
      count: 2
    };

    assert.deepEqual(A[name]([fn, 1, fn], A.literal(fn)), expected[name]);
  });
}

for (const name of ['findAll', 'findAllIndexes', 'searchAll']) {
  test(`${name} supports a wrapped literal array instead of alternatives`, () => {
    const item = [1];
    const expected = {
      findAll: [item, item],
      findAllIndexes: [0, 2],
      searchAll: [
        { value: item, index: 0 },
        { value: item, index: 2 }
      ]
    };

    assert.deepEqual(A[name]([item, 1, item], A.literal(item)), expected[name]);
  });
  test(`${name} supports wrappers within the existing alternative shorthand`, () => {
    const fn = () => {
      throw new Error('invoked');
    };

    const expected = {
      findAll: [fn, 2],
      findAllIndexes: [0, 1],
      searchAll: [
        { value: fn, index: 0 },
        { value: 2, index: 1 }
      ]
    };

    assert.deepEqual(A[name]([fn, 2, 3], [A.literal(fn), 2]), expected[name]);
  });
}

for (const name of ['remove', 'removeLast', 'removeAll', 'retainAll']) {
  test(`${name} accepts literal function targets and returns the original array`, () => {
    const fn = () => {
      throw new Error('invoked');
    };

    const input = [fn, 1, fn];
    const expected = { remove: [1, fn], removeLast: [fn, 1], removeAll: [1], retainAll: [fn, fn] };

    assert.equal(A[name](input, A.literal(fn)), input);
    assert.deepEqual(input, expected[name]);
  });
}

for (const name of ['replace', 'replaceLast', 'replaceAll']) {
  test(`${name} unwraps literal target and replacement functions without invocation`, () => {
    const old = () => {
      throw new Error('old was invoked');
    };

    const next = () => {
      throw new Error('new was invoked');
    };

    const input = [old, 1, old];
    const expected = { replace: [next, 1, old], replaceLast: [old, 1, next], replaceAll: [next, 1, next] };

    assert.equal(A[name](input, A.literal(old), A.literal(next)), input);
    assert.deepEqual(input, expected[name]);
  });
  test(`${name} supports literal undefined replacements and unwraps exactly one level`, () => {
    assert.deepEqual(A[name]([1], 1, A.literal(undefined)), [undefined]);
    const inner = A.literal(5);
    const input = A[name]([1], 1, A.literal(inner));

    assert.equal(input[0], inner);
    assert.equal(A[name]([1], 1, () => inner)[0], inner);
  });
}

test('literal comparisons remain strict and skip holes', () => {
  assert.deepEqual(A.findAll([, undefined], A.literal(undefined)), [undefined]);
  assert.deepEqual(A.findAllIndexes([, undefined], A.literal(undefined)), [1]);
  assert.equal(A.count([, undefined], A.literal(undefined)), 1);
  assert.deepEqual(A.findAll([NaN], A.literal(NaN)), []);
  assert.equal(A.count([-0, 0], A.literal(0)), 2);
  assert.deepEqual(A.findAll([{}, {}], A.literal({})), []);
});
test('literal supports undefined, null, symbols and empty arrays', () => {
  const symbol = Symbol('value'),
    empty = [];

  for (const value of [undefined, null, symbol, empty]) {
    assert.equal(A.search([value], A.literal(value)).value, value);
  }
});
test('literal unwraps only one target layer', () => {
  const wrapped = A.literal(1);

  assert.equal(A.find([wrapped], A.literal(wrapped)), wrapped);
  assert.deepEqual(A.findAll([1, wrapped], A.literal(wrapped)), [wrapped]);
});
test('ordinary objects cannot accidentally impersonate literal wrappers', () => {
  const fn = () => {
    throw new Error('invoked');
  };

  const fake = { value: fn };

  assert.equal(A.find([fake], fake), fake);
  const opaque = {
    get value() {
      throw new Error('read');
    }
  };

  assert.equal(A.find([opaque], opaque), opaque);
  assert.equal(A.find([fn], fake), undefined);
});
test('existing shorthand, predicate truthiness and empty alternatives remain unchanged', () => {
  const item = [1];

  assert.deepEqual(A.findAll([item, 1], item), [1]);
  assert.deepEqual(A.findAll([item, 1], [item]), [item]);
  assert.deepEqual(A.findAll([1, 2], []), []);
  assert.deepEqual(
    A.findAll([1, 2], () => 'yes'),
    [1, 2]
  );
});
test('always-literal parameters do not unwrap wrappers', () => {
  const wrapped = A.literal(1);

  assert.equal(A.contains([1], wrapped), false);
  assert.equal(A.contains([wrapped], wrapped), true);
  assert.equal(A.indexOf([wrapped], wrapped), 0);
  assert.equal(A.append([], wrapped)[0], wrapped);
  assert.equal(A.setEach([{}], 'value', wrapped)[0].value, wrapped);
});
test('wrapped replacement does not cause deleted positions to be recreated', () => {
  const input = [1, 2];
  const target = (value, index) => {
    if (index === 1) input.length = 0;

    return true;
  };

  assert.deepEqual(A.replaceAll(input, target, A.literal(9)), []);
});
