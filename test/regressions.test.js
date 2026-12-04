'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = process.env.ARRAYS_TEST_ROOT || path.join(__dirname, '..');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require(root);
const load = (name) =>
  globalThis[Symbol.for('go-arrays.test.esm')] ? A[name] : require(path.join(root, 'src', name + '.js'));

test('package root exposes all 60 functions without globals', () => {
  const arrays = globalThis[Symbol.for('go-arrays.test.esm')] || require(root);

  assert.equal(Object.keys(arrays).length, 60);
  for (const fn of Object.values(arrays)) assert.equal(typeof fn, 'function');
});
test('indexOf is a loadable named function', () => assert.equal(load('indexOf')([1, 2], 2), 1));
test('removeAt sorts numerically and leaves caller indexes untouched', () => {
  const input = Array.from({ length: 12 }, (_, i) => i);
  const indexes = [10, 2];

  assert.equal(load('removeAt')(input, indexes), input);
  assert.deepEqual(input, [0, 1, 3, 4, 5, 6, 7, 8, 9, 11]);
  assert.deepEqual(indexes, [10, 2]);
});
test('removeAt deduplicates indexes', () => {
  assert.deepEqual(load('removeAt')(['a', 'b', 'c', 'd'], [1, 1]), ['a', 'c', 'd']);
});
for (const [input, predicate, expected] of [
  [[1, 2, 3], () => false, []],
  [[1, 2, 3], (n) => n === 2, [2]],
  [[1, 2, 3, 4], (n) => n === 2, [2]]
])
  test(`retainAll handles ${JSON.stringify(expected)} from ${input.length} elements`, () => {
    assert.deepEqual(load('retainAll')(input, predicate), expected);
  });
test('appendAll supports self-aliasing without unbounded growth', () => {
  // A write guard makes the original runaway algorithm fail safely.
  const target = [1, 2];
  let writes = 0;
  const array = new Proxy(target, {
    set(a, k, v) {
      if (++writes > 20) throw new Error('runaway append');

      return Reflect.set(a, k, v);
    }
  });

  assert.doesNotThrow(() => load('appendAll')(array, array));
  assert.deepEqual(target, [1, 2, 1, 2]);
});
test('lastIndexOf cannot return an index past the array', () =>
  assert.equal(load('lastIndexOf')([1], undefined, 5), -1));
test('findLastIndex clamps a high starting index', () =>
  assert.equal(
    load('findLastIndex')([1], () => true, 5),
    0
  ));
test('findAllIndexes never returns negative phantom positions', () =>
  assert.deepEqual(load('findAllIndexes')([1], undefined, -2), []));
test('replaceLast cannot extend an array through a phantom match', () =>
  assert.deepEqual(load('replaceLast')([1], undefined, 9, 5), [1]));
test('lastIndexOfSub continues before an incomplete final candidate', () => {
  assert.equal(load('lastIndexOfSub')(['a', 'b', 'a'], ['a', 'b']), 0);
});
test('searchLast returns a value/index record', () => {
  assert.deepEqual(load('searchLast')(['a', 'b', 'a'], 'a'), { value: 'a', index: 2 });
});
test('replaceAll callback receives the original source index', () => {
  assert.deepEqual(
    load('replaceAll')(
      [10, 20, 30],
      (n) => n >= 20,
      (_, index) => index
    ),
    [10, 1, 2]
  );
});
test('count treats an array target as a literal array', () => {
  const item = [1];

  assert.equal(load('count')([item, item], item), 2);
});
test('intersect handles array-valued elements and does not leak globals', () => {
  const item = [1];

  assert.deepEqual(load('intersect')([item], [item]), [item]);
  assert.equal(Object.hasOwn(globalThis, 'indexes'), false);
});
test('iterator rejects a zero step', () => assert.throws(() => load('iterator')([1, 2], 0, 2, 0), RangeError));
test('flat preserves non-array records and functions', () => {
  const fn = () => 42;
  const record = { length: 0, name: 'record' };
  let result;

  assert.doesNotThrow(() => {
    result = load('flat')([fn, record]);
  });
  assert.deepEqual(result, [fn, record]);
});
test('insertAll supports a million items without argument expansion', () => {
  const input = ['start', 'end'];
  const values = Array.from({ length: 1_000_000 }, (_, i) => i);

  load('insertAll')(input, 1, values);
  assert.equal(input.length, 1_000_002);
  assert.equal(input[0], 'start');
  assert.equal(input[1], 0);
  assert.equal(input[1_000_000], 999_999);
  assert.equal(input[1_000_001], 'end');
});
test('filter accepts truthy predicate results', () =>
  assert.deepEqual(
    load('filter')([0, 1, 2], (n) => n),
    [1, 2]
  ));
test('map snapshots the starting length', () => {
  const input = [1];

  assert.deepEqual(
    load('map')(input, (n) => {
      if (input.length < 5) input.push(2);

      return n;
    }),
    [1]
  );
});
test('fill normalizes bounds instead of extending the array', () => {
  const input = [1, 2, 3];

  assert.deepEqual(load('fill')(input, 9, -2, 10), [1, 9, 9]);
  assert.equal(Object.hasOwn(input, '-2'), false);
});

test('uniqueBy keeps only the first occurrence of each key', () => {
  assert.deepEqual(
    load('uniqueBy')(
      [
        { id: 1, value: 'first' },
        { id: 1, value: 'last' }
      ],
      (x) => x.id
    ),
    [{ id: 1, value: 'first' }]
  );
});
test('chunk preserves holes instead of replacing them with undefined', () => {
  assert.deepEqual(load('chunk')([, 1], 1), [new Array(1), [1]]);
});
test('partition accepts truthy predicate results', () => {
  assert.deepEqual(
    load('partition')([1, 2], () => 'yes'),
    [[1, 2], []]
  );
});
test('countBy accumulates counts instead of resetting them', () => {
  assert.deepEqual([...load('countBy')([1, 1, 1], (value) => value)], [[1, 3]]);
});
test('keyBy rejects duplicate keys by default', () => {
  assert.throws(() => load('keyBy')([1, 1], (value) => value), /duplicate key/);
});
test('move destination is the final index rather than a splice boundary', () => {
  assert.deepEqual(load('move')([0, 1, 2, 3], 1, 3), [0, 2, 3, 1]);
});
test('literal undefined matches present slots only', () => {
  assert.deepEqual(load('findAllIndexes')([, undefined], load('literal')(undefined)), [1]);
});

test('groupBy preserves every duplicate occurrence in a group', () => {
  assert.deepEqual(
    [...A.groupBy([1, 1, 2], (value) => value)],
    [
      [1, [1, 1]],
      [2, [2]]
    ]
  );
});
test('excludeBy removes every matching key rather than a single occurrence', () => {
  assert.deepEqual(
    A.excludeBy([1, 1, 2], [1], (value) => value),
    [2]
  );
});
test('includeBy preserves every included duplicate', () => {
  assert.deepEqual(
    A.includeBy([1, 1, 2], [1], (value) => value),
    [1, 1]
  );
});
test('membership snapshots a supplied Set before callback mutations', () => {
  const keys = new Set([1]);

  assert.deepEqual(
    A.includeBy([1, 2], keys, (value) => {
      keys.add(2);

      return value;
    }),
    [1]
  );
});
test('orderBy honors independent ascending and descending rules', () => {
  assert.deepEqual(
    A.orderBy(
      [
        { a: 1, b: 2 },
        { a: 2, b: 2 },
        { a: 2, b: 1 }
      ],
      [{ select: (value) => value.a, order: 'desc' }, { select: (value) => value.b }]
    ),
    [
      { a: 2, b: 1 },
      { a: 2, b: 2 },
      { a: 1, b: 2 }
    ]
  );
});
test('orderBy computes each selector key once per item', () => {
  let calls = 0;

  A.orderBy(
    [3, 2, 1],
    [
      {
        select: (value) => {
          calls++;

          return value;
        }
      }
    ]
  );
  assert.equal(calls, 3);
});
test('orderBy missing placement is independent of descending direction', () => {
  assert.deepEqual(A.orderBy([undefined, 1, 3, null], [{ select: (value) => value, order: 'desc' }]), [
    3,
    1,
    undefined,
    null
  ]);
});
test('keyBy duplicate errors expose the original first index', () => {
  assert.throws(
    () => A.keyBy([1, 2, 1], (value) => value),
    (error) => {
      assert.equal(error.code, 'GO_ARRAYS_DUPLICATE_KEY');
      assert.equal(error.firstIndex, 0);
      assert.equal(error.index, 2);

      return true;
    }
  );
});
