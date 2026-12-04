'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

for (const name of ['uniqueBy', 'chunk', 'partition', 'countBy', 'keyBy', 'move']) {
  test(`${name} is a public function`, () => assert.equal(typeof A[name], 'function'));
}

test('uniqueBy retains first records, source order and references', () => {
  const first = { id: 2, name: 'first' };
  const second = { id: 1 };
  const source = [first, second, { id: 2, name: 'later' }];
  const result = A.uniqueBy(source, (row) => row.id);

  assert.deepEqual(result, [first, second]);
  assert.equal(result[0], first);
  assert.equal(source.length, 3);
  assert.notEqual(result, source);
});
test('uniqueBy uses SameValueZero keys without structural object matching', () => {
  const key = {};
  const values = [NaN, NaN, -0, 0, key, key, {}, {}, undefined, undefined];
  const result = A.uniqueBy(values, (value) => value);

  assert.equal(result.length, 6);
  assert.ok(Number.isNaN(result[0]));
  assert.ok(Object.is(result[1], -0));
  assert.equal(result[2], key);
  assert.notEqual(result[3], result[4]);
  assert.equal(result[5], undefined);
});
test('uniqueBy does not serialize composite keys', () => {
  const rows = [{ id: 1 }, { id: 1 }];

  assert.deepEqual(
    A.uniqueBy(rows, (row) => [row.id]),
    rows
  );
});

test('chunk handles empty, exact, partial, oversized and unit chunks', () => {
  assert.deepEqual(A.chunk([], 3), []);
  assert.deepEqual(A.chunk([1, 2, 3, 4], 2), [
    [1, 2],
    [3, 4]
  ]);
  assert.deepEqual(A.chunk([1, 2, 3], 2), [[1, 2], [3]]);
  assert.deepEqual(A.chunk([1, 2], Number.MAX_SAFE_INTEGER), [[1, 2]]);
  assert.deepEqual(A.chunk([1, 2], 1), [[1], [2]]);
});
test('chunk copies containers, not their elements', () => {
  const record = {};
  const source = [record, 2];
  const result = A.chunk(source, 1);

  assert.equal(result[0][0], record);
  result[1][0] = 3;
  assert.deepEqual(source, [record, 2]);
});
test('chunk preserves positions and holes, including undefined and inherited entries', () => {
  const source = [, undefined, , 4];

  source.length = 5;
  const result = A.chunk(source, 2);

  assert.deepEqual(result, [[, undefined], [, 4], new Array(1)]);
  const arrayLike = Object.assign(Object.create({ 1: 'inherited' }), { length: 3, 2: 'own' });

  assert.deepEqual(A.chunk(arrayLike, 2), [[, 'inherited'], ['own']]);
});
test('chunk supports strings, typed arrays and cross-realm arrays', () => {
  assert.deepEqual(A.chunk('abc', 2), [['a', 'b'], ['c']]);
  assert.deepEqual(A.chunk(new Uint8Array([1, 2, 3]), 2), [[1, 2], [3]]);
  assert.deepEqual(A.chunk(vm.runInNewContext('[1,2,3]'), 2), [[1, 2], [3]]);
});
test('chunk ignores caller slice and species, reads length once', () => {
  class Source extends Array {
    static get [Symbol.species]() {
      throw new Error('species');
    }
  }
  const source = new Source(1, 2, 3);

  source.slice = () => {
    throw new Error('slice');
  };

  assert.deepEqual(A.chunk(source, 2), [[1, 2], [3]]);
  let reads = 0;
  const input = {
    0: 1,
    1: 2,
    get length() {
      reads++;

      return 2;
    }
  };

  assert.deepEqual(A.chunk(input, 1), [[1], [2]]);
  assert.equal(reads, 1);
});
for (const size of [0, -1, 1.2, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1]) {
  test(`chunk rejects invalid numeric size ${size} even for empty input`, () => {
    assert.throws(() => A.chunk([], size), RangeError);
  });
}

for (const size of [undefined, null, '2', {}, 1n]) {
  test(`chunk rejects nonnumeric size ${String(size)}`, () => assert.throws(() => A.chunk([], size), TypeError));
}

test('partition produces ordered groups in one evaluation per present item', () => {
  const values = [1, 2, 3, 4];
  const seen = [];
  const result = A.partition(values, (value, index) => {
    seen.push(index);

    return value % 2;
  });

  assert.deepEqual(result, [
    [1, 3],
    [2, 4]
  ]);
  assert.deepEqual(seen, [0, 1, 2, 3]);
  assert.deepEqual(values, [1, 2, 3, 4]);
});
test('partition handles empty, all true and all false with truthiness', () => {
  assert.deepEqual(
    A.partition([], () => true),
    [[], []]
  );
  assert.deepEqual(
    A.partition([1, 2], () => ({})),
    [[1, 2], []]
  );
  assert.deepEqual(
    A.partition([1, 2], () => ''),
    [[], [1, 2]]
  );
});

test('countBy returns ordered Map counts, including dangerous-looking string keys', () => {
  const result = A.countBy(['open', '__proto__', 'open', 'constructor'], (value) => value);

  assert.ok(result instanceof Map);
  assert.deepEqual(
    [...result],
    [
      ['open', 2],
      ['__proto__', 1],
      ['constructor', 1]
    ]
  );
});
test('countBy distinguishes object identities and counts NaN and signed zeros', () => {
  const a = {},
    b = {},
    symbol = Symbol('key');

  assert.deepEqual(
    [...A.countBy([a, a, b, NaN, NaN, -0, +0, symbol, symbol], (value) => value)],
    [
      [a, 2],
      [b, 1],
      [NaN, 2],
      [0, 2],
      [symbol, 2]
    ]
  );
});

test('keyBy indexes original records and throws on duplicate keys by default', () => {
  const rows = [{ id: 1 }, { id: 2 }];
  const result = A.keyBy(rows, (row) => row.id);

  assert.ok(result instanceof Map);
  assert.equal(result.get(1), rows[0]);
  assert.equal(result.get(9), undefined);
  assert.throws(() => A.keyBy([1, 1], (value) => value), /duplicate key/);
  assert.throws(() => A.keyBy([1, 1], (value) => value, { duplicates: 'error' }), /duplicate key/);
});
test('keyBy collision options keep first or last without reordering keys', () => {
  const rows = [{ id: 2, name: 'first' }, { id: 1 }, { id: 2, name: 'last' }];
  const first = A.keyBy(rows, (row) => row.id, { duplicates: 'first' });
  const last = A.keyBy(rows, (row) => row.id, { duplicates: 'last' });

  assert.equal(first.get(2), rows[0]);
  assert.equal(last.get(2), rows[2]);
  assert.deepEqual([...last.keys()], [2, 1]);
  assert.equal(rows.length, 3);
});
test('keyBy detects duplicates when stored value is undefined', () => {
  assert.throws(() => A.keyBy([undefined, undefined], () => 'key'), /duplicate key/);
});
test('keyBy collision detection uses SameValueZero and never coerces keys', () => {
  assert.throws(() => A.keyBy([NaN, NaN], (value) => value), /duplicate key/);
  assert.throws(() => A.keyBy([-0, +0], (value) => value), /duplicate key/);
  const key = {
    toString() {
      throw new Error('coercion');
    }
  };

  assert.throws(() => A.keyBy([1, 2], () => key), /duplicate key/);
  assert.equal(A.keyBy([{}, {}], (value) => value).size, 2);
});
test('keyBy validates options even for empty input', () => {
  for (const options of [null, 1, '', [], () => {}, { duplicates: 'overwrite' }]) {
    assert.throws(() => A.keyBy([], (value) => value, options), TypeError);
  }

  assert.deepEqual(
    A.keyBy([], (value) => value, {}),
    new Map()
  );
  assert.deepEqual(
    A.keyBy([], (value) => value, undefined),
    new Map()
  );
});
test('keyBy reads the collision option once and propagates getter errors', () => {
  let count = 0;
  const options = {
    get duplicates() {
      count++;

      return 'last';
    }
  };

  assert.deepEqual([...A.keyBy([1, 1], (value) => value, options)], [[1, 1]]);
  assert.equal(count, 1);
  const error = new Error('options failed');

  assert.throws(
    () =>
      A.keyBy([], (x) => x, {
        get duplicates() {
          throw error;
        }
      }),
    (e) => e === error
  );
});

for (const name of ['uniqueBy', 'partition', 'countBy', 'keyBy']) {
  test(`${name} skips holes, visits inherited entries and binds callback context`, () => {
    const input = Object.assign(Object.create({ 1: 9 }), { 2: undefined, length: 4 });
    const visits = [];

    A[name](input, function (value, index, array) {
      assert.equal(this, input);
      assert.equal(array, input);
      visits.push([value, index]);

      return index;
    });
    assert.deepEqual(visits, [
      [9, 1],
      [undefined, 2]
    ]);
  });
  test(`${name} snapshots length and captures values before callback mutation`, () => {
    const input = [1, 2, 3];
    const seen = [];
    const output = A[name](input, function (value, index) {
      seen.push(value);
      if (index === 0) {
        input[0] = 99;
        input[1] = 5;
        delete input[2];
        input.push(4);
      }

      return value;
    });

    assert.deepEqual(seen, [1, 5]);
    if (name === 'partition') assert.deepEqual(output, [[1, 5], []]);
    if (name === 'uniqueBy') assert.deepEqual(output, [1, 5]);
    if (name === 'keyBy')
      assert.deepEqual(
        [...output],
        [
          [1, 1],
          [5, 5]
        ]
      );
    if (name === 'countBy')
      assert.deepEqual(
        [...output],
        [
          [1, 1],
          [5, 1]
        ]
      );
  });
  test(`${name} validates callbacks on empty input and propagates their errors`, () => {
    for (const callback of [undefined, null, 1, {}, []]) assert.throws(() => A[name]([], callback), TypeError);
    const error = new Error('callback failed');

    assert.throws(
      () =>
        A[name]([1], () => {
          throw error;
        }),
      (value) => value === error
    );
  });
  test(`${name} accepts strings and typed arrays and reads values once`, () => {
    assert.doesNotThrow(() => A[name]('ab', (value) => value));
    assert.doesNotThrow(() => A[name](new Uint8Array([1, 2]), (value) => value));
    let lengths = 0,
      values = 0;

    A[name](
      {
        get length() {
          lengths++;

          return 1;
        },
        get 0() {
          values++;

          return 4;
        }
      },
      (value) => value
    );
    assert.equal(lengths, 1);
    assert.equal(values, 1);
  });
}

for (const name of ['uniqueBy', 'chunk', 'partition', 'countBy', 'keyBy']) {
  test(`${name} rejects invalid input collections`, () => {
    for (const input of [null, undefined, 1, () => {}, new Set(), { length: -1 }, { length: 1.5 }]) {
      assert.throws(() => A[name](input, name === 'chunk' ? 1 : (value) => value), TypeError);
    }
  });
}

test('move uses the final destination index in both directions', () => {
  const values = ['a', 'b', 'c', 'd'];

  assert.equal(A.move(values, 1, 3), values);
  assert.deepEqual(values, ['a', 'c', 'd', 'b']);
  A.move(values, 3, 0);
  assert.deepEqual(values, ['b', 'a', 'c', 'd']);
});
test('move resolves both negative positions against original length', () => {
  assert.deepEqual(A.move([0, 1, 2, 3], -1, -3), [0, 3, 1, 2]);
  assert.deepEqual(A.move([0, 1, 2, 3], -4, -1), [1, 2, 3, 0]);
});
test('move preserves sparse slots and distinguishes explicit undefined', () => {
  assert.deepEqual(A.move([, undefined, 2], 0, 2), [undefined, 2, ,]);
  assert.deepEqual(A.move([undefined, 2, ,], 2, 0), [, undefined, 2]);
  assert.deepEqual(A.move([1, , 3, , 5], 0, 4), [, 3, , 5, 1]);
  assert.deepEqual(A.move([1, , 3, , 5], 4, 0), [5, 1, , 3, ,]);
});
test('move same-index is a no-op, even on frozen input or throwing getter', () => {
  const frozen = Object.freeze([1]);

  assert.equal(A.move(frozen, 0, -1), frozen);
  const input = [1];

  Object.defineProperty(input, 0, {
    get() {
      throw new Error('read');
    }
  });
  assert.equal(A.move(input, 0, 0), input);
});
test('move preserves object identity and accepts cross-realm arrays', () => {
  const item = {};
  const input = [item, 2];

  A.move(input, 0, 1);
  assert.equal(input[1], item);
  const crossRealm = vm.runInNewContext('[1,2,3]');

  assert.equal(A.move(crossRealm, 0, 2), crossRealm);
  assert.deepEqual([...crossRealm], [2, 3, 1]);
});
test('move validates both positions before mutating, with no clamping', () => {
  for (const pair of [
    [-4, 0],
    [0, 3],
    [3, 3],
    [0, -4],
    [0, 1.5],
    [NaN, 1],
    [0, Infinity]
  ]) {
    const source = [1, 2, 3];

    assert.throws(() => A.move(source, ...pair), RangeError);
    assert.deepEqual(source, [1, 2, 3]);
  }

  for (const pair of [
    [undefined, 1],
    [0, undefined],
    ['0', 1],
    [0, null]
  ]) {
    assert.throws(() => A.move([1, 2], ...pair), TypeError);
  }

  assert.throws(() => A.move([], 0, 0), RangeError);
  for (const value of ['ab', new Uint8Array([1]), { 0: 1, length: 1 }, null]) {
    assert.throws(() => A.move(value, 0, 0), TypeError);
  }
});
test('move propagates restricted writes and never expands length', () => {
  assert.throws(() => A.move(Object.freeze([1, 2]), 0, 1), TypeError);
  const input = [1, 2];

  Object.defineProperty(input, 'length', { writable: false });
  assert.deepEqual(A.move(input, 0, 1), [2, 1]);
});
test('move agrees with a splice reference for all positions in small dense arrays', () => {
  for (let size = 1; size <= 12; size++)
    for (let from = 0; from < size; from++)
      for (let to = 0; to < size; to++) {
        const source = Array.from({ length: size }, (_, i) => i);
        const expected = source.slice();
        const [item] = expected.splice(from, 1);

        expected.splice(to, 0, item);
        assert.deepEqual(A.move(source, from, to), expected);
      }
});
test('chunk handles large input without argument expansion', () => {
  const input = Array.from({ length: 100001 }, (_, i) => i);
  const chunks = A.chunk(input, 50000);

  assert.deepEqual(
    chunks.map((chunk) => chunk.length),
    [50000, 50000, 1]
  );
  assert.deepEqual(chunks.flat(), input);
});
