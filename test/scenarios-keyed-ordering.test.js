'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

for (const name of ['includeBy', 'excludeBy']) {
  test(`membership interactions: ${name} selects array-like keys before iterator protocol`, () => {
    const keys = {
      0: 1,
      length: 1,
      get [Symbol.iterator]() {
        return assert.fail('iterated array-like keys');
      }
    };

    assert.deepEqual(
      A[name]([1, 2], keys, (x) => x),
      name === 'includeBy' ? [1] : [2]
    );
    const invalid = {
      length: -1,
      *[Symbol.iterator]() {
        yield 1;
      }
    };

    assert.throws(() => A[name]([1], invalid, (x) => x), TypeError);
  });
  test(`membership interactions: ${name} consumes keys even for an empty source`, () => {
    let visits = 0;

    function* keys() {
      visits++;
      yield 1;
      visits++;
      yield 2;
    }

    assert.deepEqual(
      A[name]([], keys(), (x) => x),
      []
    );
    assert.equal(visits, 2);
  });
  test(`membership interactions: ${name} source and key-list aliasing stays stable`, () => {
    const input = [1, 2, 3];
    const result = A[name](input, input, (value, i) => {
      if (i === 0) {
        input[1] = 9;
        input.push(4);
      }

      return value;
    });

    assert.deepEqual(result, name === 'includeBy' ? [1, 3] : [9]);
  });
  test(`membership interactions: ${name} captures source length before consuming keys`, () => {
    const input = [1];

    function* keys() {
      input.push(2);
      yield 1;
      yield 2;
    }

    const seen = [];

    A[name](input, keys(), (value, i) => {
      seen.push(i);

      return value;
    });
    assert.deepEqual(seen, [0]);
  });
  test(`membership interactions: ${name} consumes iterator once then never touches it in selectors`, () => {
    let finished = false;

    function* keys() {
      try {
        yield 1;
        yield 2;
      } finally {
        finished = true;
      }
    }

    const iterator = keys();

    A[name]([1, 2], iterator, (value) => {
      assert.equal(finished, true);

      return value;
    });
    assert.deepEqual(iterator.next(), { done: true, value: undefined });
  });
  test(`membership interactions: ${name} treats Map entries as identity keys, not implicit map keys`, () => {
    assert.deepEqual(
      A[name]([1], new Map([[1, 'value']]), (x) => x),
      name === 'includeBy' ? [] : [1]
    );
  });
  test(`membership interactions: ${name} empty membership still evaluates every source selector`, () => {
    const seen = [];

    A[name]([1, , 3], [], (v, i) => {
      seen.push(i);

      return v;
    });
    assert.deepEqual(seen, [0, 2]);
  });
  test(`membership interactions: ${name} validates malformed iterator protocols`, () => {
    for (const keys of [
      { [Symbol.iterator]: 1 },
      {
        [Symbol.iterator]() {
          return {};
        }
      },
      {
        [Symbol.iterator]() {
          return {
            next() {
              return 1;
            }
          };
        }
      }
    ]) {
      assert.throws(() => A[name]([1], keys, (x) => x), TypeError);
    }
  });
}

test('groupBy creates independent mutable group containers even for frozen source rows', () => {
  const first = Object.freeze({ key: 1 }),
    second = Object.freeze({ key: 2 });
  const groups = A.groupBy(Object.freeze([first, second, first]), (x) => x.key);

  assert.notEqual(groups.get(1), groups.get(2));
  assert.equal(groups.get(1)[0], first);
  groups.get(1).push('additional');
  assert.deepEqual(groups.get(2), [second]);
});
test('keyed operations safely handle every falsey key and prototype-looking strings', () => {
  const keys = [false, '', undefined, null, NaN, 0, 0n, '__proto__', 'constructor', 'prototype'];
  const source = keys.flatMap((key) => [{ key }, { key }]);
  const groups = A.groupBy(source, (x) => x.key),
    counts = A.countBy(source, (x) => x.key);

  assert.equal(groups.size, keys.length);
  assert.equal(counts.size, keys.length);
  for (const key of keys) {
    assert.equal(groups.get(key).length, 2);
    assert.equal(counts.get(key), 2);
  }
});
test('keyBy collision diagnostics are readonly and stop before later selectors', () => {
  const values = [, { id: 1 }, { id: 1 }, { id: 2 }],
    seen = [];
  let failure;

  try {
    A.keyBy(values, (v, i) => {
      seen.push(i);

      return v.id;
    });
  } catch (error) {
    failure = error;
  }

  assert.ok(failure instanceof Error);
  assert.equal(failure.code, 'GO_ARRAYS_DUPLICATE_KEY');
  assert.equal(failure.key, 1);
  assert.equal(failure.firstIndex, 1);
  assert.equal(failure.index, 2);
  for (const key of ['code', 'key', 'firstIndex', 'index']) {
    assert.throws(() => {
      failure[key] = null;
    }, TypeError);
    assert.equal(Object.getOwnPropertyDescriptor(failure, key).configurable, false);
  }

  assert.deepEqual(seen, [1, 2]);
});
test('ordering evaluates later rules for all entries even if first keys are unique', () => {
  const seen = [];
  const result = A.orderBy(
    [3, 1, 2],
    [
      {
        select: (v, i) => {
          seen.push(`first-${i}`);

          return v;
        }
      },
      {
        select: (v, i) => {
          seen.push(`second-${i}`);

          return -v;
        }
      }
    ]
  );

  assert.deepEqual(result, [1, 2, 3]);
  assert.deepEqual(seen, ['first-0', 'second-0', 'first-1', 'second-1', 'first-2', 'second-2']);
});
test('ordering stops evaluating later comparison rules once an earlier one differs', () => {
  assert.deepEqual(
    A.orderBy([2, 1], [{ select: (x) => x }, { select: (x) => x, compare: () => assert.fail('unneeded comparator') }]),
    [1, 2]
  );
});
test('ordering accepts very small and large finite comparator results by sign', () => {
  for (const magnitude of [Number.MIN_VALUE, Number.MAX_VALUE]) {
    assert.deepEqual(
      A.orderBy([2, 1, 3], [{ select: (x) => x, compare: (a, b) => (a === b ? -0 : a < b ? -magnitude : magnitude) }]),
      [1, 2, 3]
    );
  }
});
test('ordering comparator has no implicit receiver and receives original key references', () => {
  const first = { id: 2 },
    second = { id: 1 },
    refs = new Set([first, second]);
  const result = A.orderBy(
    [first, second],
    [
      {
        select: (x) => x,
        compare(a, b) {
          assert.equal(this, undefined);
          assert.ok(refs.has(a));
          assert.ok(refs.has(b));

          return a.id - b.id;
        }
      }
    ]
  );

  assert.deepEqual(result, [second, first]);
});
test('ordering complete ties including missing and signed-zero keys are stable', () => {
  const input = [
    { k: -0, i: 0 },
    { k: 0, i: 1 },
    { k: null, i: 2 },
    { k: undefined, i: 3 },
    { k: NaN, i: 4 }
  ];

  assert.deepEqual(A.orderBy(input, [{ select: (x) => x.k, order: 'desc' }]), input);
});
test('ordering missing-only custom keys never invokes the comparator', () => {
  const input = [undefined, NaN, null];

  assert.deepEqual(
    A.orderBy(input, [{ select: (x) => x, compare: () => assert.fail('missing passed to comparator') }]),
    input
  );
});
test('ordering selectors may not change captured rules or the captured source traversal length', () => {
  const input = [3, 2, 1];
  const second = { select: (x) => x, order: 'asc' };
  const rules = [
    {
      select: (_value) => {
        second.order = 'desc';
        second.select = () => 0;
        rules.length = 1;
        input.push(99);

        return 0;
      }
    },
    second
  ];

  assert.deepEqual(A.orderBy(input, rules), [1, 2, 3]);
});
test('ordering validates getters for every rule before running any selector', () => {
  let selected = 0;
  const error = new Error('configuration');

  assert.throws(
    () =>
      A.orderBy(
        [1],
        [
          {
            select: () => {
              selected++;
            }
          },
          {
            get select() {
              throw error;
            }
          }
        ]
      ),
    (e) => e === error
  );
  assert.equal(selected, 0);
});
test('ordering all-hole input is dense empty and never invokes a selector', () => {
  assert.deepEqual(A.orderBy(new Array(4), [{ select: () => assert.fail('selected hole') }]), []);
});
test('ordering rejects invalid singleton key domains without needing a comparison', () => {
  for (const value of [Symbol('x'), {}, new Date(), () => {}])
    assert.throws(() => A.orderBy([value], [{ select: (x) => x }]), TypeError);
});
