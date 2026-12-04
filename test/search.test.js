'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

for (const [name, args, expected] of [
  ['indexOf', [[1, 2, 1], 1], 0],
  ['indexOf', [[1, 2, 1], 1, -1], 2],
  ['indexOf', [[1], 1, 9], -1],
  ['indexOf', [[NaN], NaN], -1],
  ['lastIndexOf', [[1, 2, 1], 1], 2],
  ['lastIndexOf', [[1, 2, 1], 1, -2], 0],
  ['lastIndexOf', [[1], 1, -9], -1],
  ['contains', [[1, '1'], '1'], true],
  ['contains', [[NaN], NaN], false],
  ['findIndex', [[1, 2, 3], (n) => n > 1], 1],
  ['findLastIndex', [[1, 2, 3], (n) => n > 1], 2],
  ['find', [[1, 2, 3], (n) => n > 1], 2],
  ['findLast', [[1, 2, 3], (n) => n > 1], 3],
  ['find', [[], 1], undefined],
  ['findLast', [[], 1], undefined],
  ['findLastIndex', [[], () => true], -1],
  [
    'findAll',
    [
      [0, 1, 2, 1],
      [2, 1]
    ],
    [1, 2, 1]
  ],
  [
    'findAllIndexes',
    [
      [0, 1, 2, 1],
      [2, 1, 1]
    ],
    [1, 2, 3]
  ],
  ['search', [[1, 2], (n) => n], { value: 1, index: 0 }],
  ['searchLast', [[1, 2], (n) => n], { value: 2, index: 1 }],
  ['search', [[1], 9], undefined],
  ['searchLast', [[1], 9], undefined],
  [
    'searchAll',
    [
      [1, 2, 1],
      [2, 1, 1]
    ],
    [
      { value: 1, index: 0 },
      { value: 2, index: 1 },
      { value: 1, index: 2 }
    ]
  ],
  ['count', [[1, 2, 1], 1], 2],
  ['count', [[1, 2, 1], 1, 1], 1],
  ['count', [[0, 1, 2], (n) => n], 2],
  ['count', [[], () => true], 0]
])
  test(`${name}: ${String(args[0])} case ${JSON.stringify(expected)}`, () =>
    assert.deepEqual(A[name](...args), expected));

for (const name of [
  'find',
  'findIndex',
  'findLast',
  'findLastIndex',
  'findAll',
  'findAllIndexes',
  'search',
  'searchLast',
  'searchAll',
  'count'
]) {
  test(`${name} gives predicates their source, original index and this`, () => {
    const input = [10, 20];
    const seen = [];

    A[name](input, function (value, index, array) {
      assert.equal(this, input);
      assert.equal(array, input);
      assert.equal(input[index], value);
      seen.push(index);

      return true;
    });
    assert.ok(seen.length > 0);
  });
  test(`${name} propagates user callback errors`, () => {
    const error = new Error('callback failed');

    assert.throws(
      () =>
        A[name]([1], () => {
          throw error;
        }),
      (e) => e === error
    );
  });
}

test('single-match array values use reference identity', () => {
  const item = [1];

  assert.equal(A.findIndex([item], item), 0);
  assert.equal(A.findIndex([[1]], item), -1);
});
test('all-match arrays contain alternatives with nested arrays as literal values', () => {
  const item = [1];

  assert.deepEqual(A.findAll([item, 1, 2], [item]), [item]);
  assert.deepEqual(A.findAllIndexes([item, 1, 2], [item, (n) => n === 2]), [0, 2]);
  assert.deepEqual(A.findAll([1], []), []);
});
test('function-valued elements can be matched without invoking them', () => {
  const fn = () => {
    throw new Error('do not invoke');
  };

  assert.equal(A.indexOf([fn], fn), 0);
  assert.equal(
    A.count([fn], (value) => value === fn),
    1
  );
});
test('search snapshots values before a matching callback changes them', () => {
  const input = [1];

  assert.deepEqual(
    A.search(input, () => {
      input[0] = 2;

      return true;
    }),
    { value: 1, index: 0 }
  );
});
test('all-match scanning snapshots length and preserves numerical source order', () => {
  const input = Array.from({ length: 15 }, (_, i) => i);

  assert.deepEqual(
    A.findAllIndexes(input, (value) => {
      input.push(99);

      return value === 2 || value === 10;
    }),
    [2, 10]
  );
});
test('literal search skips holes; predicates visit them as undefined', () => {
  const sparse = [, undefined];

  assert.equal(A.indexOf(sparse, undefined), 1);
  assert.deepEqual(A.findAllIndexes(sparse, undefined), [1]);
  assert.deepEqual(
    A.findAllIndexes(sparse, (v) => v === undefined),
    [0, 1]
  );
  assert.equal(
    A.findIndex(sparse, (v) => v === undefined),
    0
  );
  assert.equal(A.count(sparse, undefined), 1);
});

for (const [name, input, sub, from, expected] of [
  ['indexOfSub', [1, 2, 1, 2], [1, 2], undefined, 0],
  ['indexOfSub', [1, 2, 1, 2], [1, 2], 1, 2],
  ['indexOfSub', [1, 2], [1, 2, 3], undefined, -1],
  ['indexOfSub', [1, 2], [2, 1], undefined, -1],
  ['indexOfSub', [1, 2, 3], [2], -2, 1],
  ['lastIndexOfSub', [1, 2, 1, 2], [1, 2], undefined, 2],
  ['lastIndexOfSub', [1, 2, 1, 2], [1, 2], 1, 0],
  ['lastIndexOfSub', [1, 2], [1], -9, -1],
  ['indexOfSub', [], [], undefined, 0],
  ['indexOfSub', [1, 2], [], 9, 2],
  ['lastIndexOfSub', [1, 2], [], undefined, 2],
  ['lastIndexOfSub', [], [1], undefined, -1]
])
  test(`${name} subarray ${input}/${sub} from ${from}`, () => assert.equal(A[name](input, sub, from), expected));
