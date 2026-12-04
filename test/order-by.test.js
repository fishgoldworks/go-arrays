'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');
const ascending = [{ select: (x) => x }];

test('orderBy is a public function', () => assert.equal(typeof A.orderBy, 'function'));
test('orderBy applies compound rules and independent directions without mutating input', () => {
  const items = Object.freeze([
    { priority: 1, created: 3, id: 'a' },
    { priority: 2, created: 4, id: 'b' },
    { priority: 1, created: 2, id: 'c' },
    { priority: 2, created: 1, id: 'd' }
  ]);
  const ordered = A.orderBy(items, [{ select: (x) => x.priority, order: 'desc' }, { select: (x) => x.created }]);

  assert.deepEqual(
    ordered.map((x) => x.id),
    ['d', 'b', 'c', 'a']
  );
  assert.equal(ordered[0], items[3]);
  assert.deepEqual(
    items.map((x) => x.id),
    ['a', 'b', 'c', 'd']
  );
});
test('orderBy remains stable when all keys tie', () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }];

  assert.deepEqual(A.orderBy(items, [{ select: () => 1 }]), items);
  assert.deepEqual(A.orderBy(items, [{ select: (x) => x, compare: () => 0 }]), items);
});
test('orderBy computes each key once for each present value and supplies callback context', () => {
  const items = [, 3, 1, , 2];
  const calls = [];
  const select = function (value, index, original) {
    assert.equal(this, items);
    assert.equal(original, items);
    calls.push(index);

    return value;
  };

  assert.deepEqual(A.orderBy(items, [{ select }, { select }]), [1, 2, 3]);
  assert.deepEqual(calls, [1, 1, 2, 2, 4, 4]);
});
test('orderBy reads each present element and length only once', () => {
  let lengths = 0,
    values = 0;
  const source = {
    get length() {
      lengths++;

      return 2;
    },
    get 0() {
      values++;

      return 2;
    },
    get 1() {
      values++;

      return 1;
    }
  };

  assert.deepEqual(A.orderBy(source, ascending), [1, 2]);
  assert.equal(lengths, 1);
  assert.equal(values, 2);
});
test('orderBy snapshots traversal length and observes later deletion', () => {
  const items = [3, 2, 1];
  const result = A.orderBy(items, [
    {
      select(value, index) {
        if (!index) {
          delete items[1];
          items.push(0);
        }

        return value;
      }
    }
  ]);

  assert.deepEqual(result, [1, 3]);
});
test('orderBy snapshots rule configuration before calling selectors', () => {
  let selectorReads = 0,
    directionReads = 0,
    nullReads = 0,
    compareReads = 0;
  const rule = {
    get select() {
      selectorReads++;

      return (value) => {
        rules.length = 0;

        return value;
      };
    },
    get order() {
      directionReads++;

      return 'asc';
    },
    get nulls() {
      nullReads++;

      return 'last';
    },
    get compare() {
      compareReads++;

      return undefined;
    }
  };
  const rules = [rule];

  assert.deepEqual(A.orderBy([3, 1, 2], rules), [1, 2, 3]);
  assert.deepEqual([selectorReads, directionReads, nullReads, compareReads], [1, 1, 1, 1]);
});
test('orderBy empty rules return a fresh dense shallow copy', () => {
  const input = [, { id: 1 }, , undefined];
  const result = A.orderBy(input, []);

  assert.deepEqual(result, [input[1], undefined]);
  assert.notEqual(result, input);
  assert.deepEqual(A.orderBy([], []), []);
});
test('orderBy supports primitive array-like collections', () => {
  assert.deepEqual(A.orderBy('cab', ascending), ['a', 'b', 'c']);
  assert.deepEqual(A.orderBy(new Uint8Array([3, 1, 2]), ascending), [1, 2, 3]);
});
for (const [source, expected] of [
  [
    [3, 1, 2],
    [1, 2, 3]
  ],
  [
    ['z', 'a', 'b'],
    ['a', 'b', 'z']
  ],
  [
    [true, false, true],
    [false, true, true]
  ],
  [
    [3n, 1n, 2n],
    [1n, 2n, 3n]
  ],
  [
    [Infinity, 1, -Infinity],
    [-Infinity, 1, Infinity]
  ]
]) {
  test(`orderBy sorts homogeneous ${typeof source[0]} keys without coercion`, () => {
    assert.deepEqual(A.orderBy(source, ascending), expected);
    assert.deepEqual(A.orderBy(source, [{ select: (x) => x, order: 'desc' }]), expected.slice().reverse());
  });
}

for (const direction of ['asc', 'desc']) {
  for (const nulls of ['first', 'last']) {
    test(`orderBy places null undefined and NaN ${nulls} independently of ${direction}`, () => {
      const input = [null, 2, undefined, 1, NaN];
      const ordinary = direction === 'asc' ? [1, 2] : [2, 1];
      const missing = [null, undefined, NaN];

      assert.deepEqual(
        A.orderBy(input, [{ select: (x) => x, order: direction, nulls }]),
        nulls === 'first' ? [...missing, ...ordinary] : [...ordinary, ...missing]
      );
    });
  }
}

test('orderBy missing keys tie and defer to subsequent rules', () => {
  const items = [
    { key: undefined, id: 2 },
    { key: null, id: 1 },
    { key: NaN, id: 3 }
  ];

  assert.deepEqual(
    A.orderBy(items, [{ select: (x) => x.key }, { select: (x) => x.id }]).map((x) => x.id),
    [1, 2, 3]
  );
});
test('orderBy supports custom comparators for domain objects', () => {
  const first = { rank: 2 },
    second = { rank: 1 };

  assert.deepEqual(A.orderBy([first, second], [{ select: (x) => x, compare: (a, b) => a.rank - b.rank }]), [
    second,
    first
  ]);
  assert.deepEqual(A.orderBy(['BB', 'a'], [{ select: (x) => x, compare: (a, b) => a.length - b.length }]), ['a', 'BB']);
});
test('orderBy custom comparators are not given missing keys', () => {
  const input = [null, 2, 1, NaN, undefined];

  assert.deepEqual(
    A.orderBy(input, [
      {
        select: (x) => x,
        compare(a, b) {
          assert.equal(typeof a, 'number');
          assert.equal(typeof b, 'number');
          assert.ok(!Number.isNaN(a));
          assert.ok(!Number.isNaN(b));

          return a - b;
        }
      }
    ]),
    [1, 2, null, NaN, undefined]
  );
});
test('orderBy applies direction to custom comparisons without moving missing values', () => {
  assert.deepEqual(
    A.orderBy(
      ['a', undefined, 'bbb', 'cc'],
      [{ select: (x) => x, order: 'desc', compare: (a, b) => a.length - b.length }]
    ),
    ['bbb', 'cc', 'a', undefined]
  );
});
for (const value of [NaN, Infinity, -Infinity, '1', true, undefined, Promise.resolve(1)]) {
  test(`orderBy rejects invalid comparator result ${String(value)}`, () => {
    assert.throws(() => A.orderBy([2, 1], [{ select: (x) => x, compare: () => value }]), TypeError);
  });
}

for (const input of [
  [1, '2'],
  [1, 2n],
  [false, 0]
]) {
  test(`orderBy rejects heterogeneous native key domains ${input.map((x) => typeof x).join('/')}`, () => {
    assert.throws(() => A.orderBy(input, ascending), TypeError);
  });
}

for (const key of [{}, [], new Date(), Symbol('key'), () => 1]) {
  test(`orderBy requires a comparator for unsupported key ${typeof key}`, () => {
    assert.throws(() => A.orderBy([key], ascending), TypeError);
  });
}

test('orderBy does not coerce unsupported objects or compare symbols implicitly', () => {
  const key = {
    toString() {
      throw new Error('coerced');
    },
    valueOf() {
      throw new Error('coerced');
    }
  };

  assert.throws(() => A.orderBy([key], ascending), TypeError);
  const symbol = Symbol('x');

  assert.deepEqual(A.orderBy([symbol, symbol], [{ select: (x) => x, compare: () => 0 }]), [symbol, symbol]);
});
for (const rules of [
  null,
  undefined,
  {},
  'x',
  [null],
  [1],
  [{}],
  [{ select: 'x' }],
  [{ select: (x) => x, order: 'up' }],
  [{ select: (x) => x, nulls: 'top' }],
  [{ select: (x) => x, compare: 1 }],
  new Array(1)
]) {
  test(`orderBy validates configuration even with no input: ${String(rules)}`, () => {
    assert.throws(() => A.orderBy([], rules), TypeError);
  });
}

test('orderBy propagates selectors and comparators exceptions unchanged', () => {
  const error = new Error('user');

  assert.throws(
    () =>
      A.orderBy(
        [1],
        [
          {
            select() {
              throw error;
            }
          }
        ]
      ),
    (actual) => actual === error
  );
  assert.throws(
    () =>
      A.orderBy(
        [2, 1],
        [
          {
            select: (x) => x,
            compare() {
              throw error;
            }
          }
        ]
      ),
    (actual) => actual === error
  );
});
test('orderBy rejects invalid collections', () => {
  for (const source of [null, undefined, {}, 1, () => 1, { length: 0.5 }]) {
    assert.throws(() => A.orderBy(source, ascending), TypeError);
  }
});
