'use strict';

const assert = require('assert');

module.exports = function check(A) {
  assert.strictEqual(Object.keys(A).length, 60);
  assert.deepStrictEqual(A.chunk([1, 2, 3], 2), [[1, 2], [3]]);
  assert.deepStrictEqual(A.flat([1, [2, [3]]], Infinity), [1, 2, 3]);
  assert.deepStrictEqual(A.toArray({ 0: 'a', 2: 'c', length: 3 }), ['a', , 'c']);
  assert.deepStrictEqual(
    A.map([1, , 3], (x) => x * 2),
    [2, , 6]
  );
  assert.deepStrictEqual(
    A.filter([1, , 3], (x) => x > 1),
    [3]
  );
  const iterableKeys = Object.assign(function () {}, {
    *[Symbol.iterator]() {
      yield 1;
    }
  });

  assert.deepStrictEqual(
    A.includeBy([1, 2], iterableKeys, (value) => value),
    [1]
  );
  assert.deepStrictEqual(
    A.excludeBy([1, 2], iterableKeys, (value) => value),
    [2]
  );

  const expression = /item/g;
  const equivalent = /item/g;

  expression.lastIndex = NaN;
  equivalent.lastIndex = NaN;
  assert.deepStrictEqual(A.unique([expression, expression, equivalent]), [expression]);
  const sparsePath = Object.setPrototypeOf(new Array(1), null);
  const pathRows = [{ x: 1 }];
  const oldSlot = Object.getOwnPropertyDescriptor(Array.prototype, '0');
  let readRejected = false;
  let writeRejected = false;

  Object.defineProperty(Array.prototype, '0', { value: 'x', writable: true, configurable: true });
  try {
    try {
      A.getEach(pathRows, sparsePath);
    } catch (error) {
      readRejected = error instanceof TypeError;
    }

    try {
      A.setEach(pathRows, sparsePath, 2);
    } catch (error) {
      writeRejected = error instanceof TypeError;
    }
  } finally {
    if (oldSlot) Object.defineProperty(Array.prototype, '0', oldSlot);
    else delete Array.prototype[0];
  }

  assert.strictEqual(readRejected, true);
  assert.strictEqual(writeRejected && pathRows[0].x === 1, true);

  const sparse = [, 2, , 4];

  assert.deepStrictEqual(A.copy(sparse), sparse);
  assert.deepStrictEqual(A.pick(sparse, [1, 0, 3]), [2, undefined, 4]);
  assert.deepStrictEqual(A.getEach([{ a: { b: 1 } }, {}], 'a.b'), [1, undefined]);
  const records = [{}, {}];

  A.setEach(records, 'a[0].b', 3);
  assert.deepStrictEqual(records, [{ a: [{ b: 3 }] }, { a: [{ b: 3 }] }]);
  const values = [0, 1, 2, 3];

  assert.strictEqual(A.removeAt(values, [1, 3]), values);
  assert.deepStrictEqual(values, [0, 2]);
  A.append(values, 4);
  A.insert(values, 1, 1);
  A.replaceAll(values, 4, 3);
  assert.deepStrictEqual(values, [0, 1, 2, 3]);
  const data = function () {
    throw Error('literal payload executed');
  };

  const wrapper = A.literal(data);

  assert.strictEqual(A.find([data], wrapper), data);
  assert.strictEqual(Object.isFrozen(wrapper), true);
  assert.deepStrictEqual(A.findAll([1, 2, 1], 1), [1, 1]);
  assert.deepStrictEqual(A.findAllIndexes([1, 2, 1], 1), [0, 2]);
  assert.strictEqual(A.contains([NaN], NaN), false);
  const left = { value: 1 };

  left.self = left;
  const right = { value: 1 };

  right.self = right;
  assert.deepStrictEqual(A.unique([left, right]), [left]);
  const symbol = Symbol('key');
  const a = { [symbol]: 1 };
  const b = { [symbol]: 2 };

  assert.strictEqual(A.unique([a, b]).length, 2);
  assert.strictEqual(A.unique([/x/g, /x/i]).length, 2);
  assert.strictEqual(A.unique([/x/g, /x/g]).length, 1);
  // Optional flags are compared only when this host implements them.
  for (const flag of ['s', 'd', 'v']) {
    let regexp;

    try {
      regexp = new RegExp('x', flag);
    } catch (_error) {
      continue;
    }

    assert.strictEqual(A.unique([regexp, /x/]).length, 2);
  }

  assert.deepStrictEqual(Array.from(A.groupBy(['a', 'bb', 'c'], (x) => x.length)), [
    [1, ['a', 'c']],
    [2, ['bb']]
  ]);
  assert.deepStrictEqual(Array.from(A.countBy(['a', 'a', 'b'], (x) => x)), [
    ['a', 2],
    ['b', 1]
  ]);
  assert.throws(
    () => A.keyBy([{ id: 1 }, { id: 1 }], (x) => x.id),
    (e) => e.code === 'GO_ARRAYS_DUPLICATE_KEY' && e.index === 1 && e.firstIndex === 0
  );
  assert.deepStrictEqual(
    A.includeBy([1, 1, 2, 3], new Set([1, 3]), (x) => x),
    [1, 1, 3]
  );
  assert.deepStrictEqual(
    A.excludeBy([1, 1, 2, 3], new Set([1, 3]), (x) => x),
    [2]
  );
  assert.deepStrictEqual(
    A.uniqueBy([{ id: 1 }, { id: 1 }], (x) => x.id),
    [{ id: 1 }]
  );
  const tied = Array.from({ length: 30 }, (_, i) => ({ key: i % 3, i }));
  const ordered = A.orderBy(tied, [{ select: (x) => x.key }]);

  assert.deepStrictEqual(
    ordered.map((x) => x.i),
    [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 2, 5, 8, 11, 14, 17, 20, 23, 26, 29]
  );
  const missing = A.orderBy([null, 3, 1, NaN, undefined], [{ select: (x) => x }]);

  [1, 3, null, NaN, undefined].forEach((value, i) => assert.ok(Object.is(missing[i], value)));
  assert.throws(() => A.chunk([1], 0), RangeError);
  assert.throws(() => A.map(null, (x) => x), TypeError);
  assert.throws(() => A.setEach([{}], '__proto__.polluted', true), TypeError);
  assert.strictEqual({}.polluted, undefined);
};
