'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

test('conversion: strings use UTF-16 positions rather than iterable code points', () => {
  const s = 'A\uD83D\uDE00B';
  const expected = ['A', '\uD83D', '\uDE00', 'B'];

  assert.deepEqual(A.toArray(s), expected);
  assert.deepEqual(
    A.map(s, (x) => x),
    expected
  );
  assert.deepEqual(A.chunk(s, 2), [
    ['A', '\uD83D'],
    ['\uDE00', 'B']
  ]);
  assert.deepEqual([...A.iterator(s)], expected);
  assert.equal(A.indexOf(s, '😀'), -1);
  assert.equal(A.indexOfSub(s, '😀'), 1);
});
test('conversion: zero-argument asArray returns a fresh container each time', () => {
  assert.notEqual(A.asArray(), A.asArray());
  const a = [];

  assert.deepEqual(A.asArray(a, a), [a, a]);
});
test('concat: later spreadable objects and nonspreadable arrays honor their flags', () => {
  const spreadable = { 0: 'a', 2: 'c', length: 3, [Symbol.isConcatSpreadable]: true };
  const array = [1, 2];

  array[Symbol.isConcatSpreadable] = false;
  const result = A.concat([], spreadable, array);

  assert.deepEqual(result, ['a', , 'c', array]);
  assert.equal(result[3], array);
});
test('concat: first input is copied positionally regardless of its spreadability flag', () => {
  const array = [1, 2];

  array[Symbol.isConcatSpreadable] = false;
  assert.deepEqual(A.concat(array), [1, 2]);
  const set = new Set([3]);

  assert.equal(A.concat([], set)[0], set);
});
test('concat: spreadability getter errors propagate unchanged', () => {
  const failure = new Error('spreadability');

  assert.throws(
    () =>
      A.concat([], {
        get [Symbol.isConcatSpreadable]() {
          throw failure;
        }
      }),
    (e) => e === failure
  );
});
test('pick: absent and out-of-range slots are explicit undefined without changing index order', () => {
  const input = [, 'x', , 'z'];

  assert.deepEqual(A.pick(input, [-1, 2, -4, 4, -5, 1, 1]), [
    'z',
    undefined,
    undefined,
    undefined,
    undefined,
    'x',
    'x'
  ]);
  assert.deepEqual(A.pick(input, []), []);
});
test('pick: invalid sparse and nonnumeric index entries are rejected', () => {
  for (const indexes of [new Array(1), [null], [1n], ['0'], [NaN]]) assert.throws(() => A.pick([1], indexes));
});
const opaqueFactories = [
  ['Map', () => new Map([['x', 1]])],
  ['Set', () => new Set([1])],
  ['typed array', () => new Uint8Array([1])],
  ['boxed number', () => Object(1)],
  ['Error', () => new Error('same')],
  ['function', () => function same() {}]
];

for (const [kind, create] of opaqueFactories) {
  test(`structural equality: ${kind} is opaque and uses identity`, () => {
    const a = create(),
      b = create();
    const output = A.unique([a, b, a]);

    assert.equal(output.length, 2);
    assert.equal(output[0], a);
    assert.equal(output[1], b);
  });
}

test('structural equality: only enumerable own properties contribute and key order is irrelevant', () => {
  const key = Symbol('key'),
    a = { a: 1, b: 2, [key]: 3 },
    b = { b: 2, [key]: 3, a: 1 };

  Object.defineProperty(a, 'ignored', { value: 9 });
  assert.equal(A.unique([a, b]).length, 1);
  Object.defineProperty(b, 'extra', { enumerable: true, value: 1 });
  assert.equal(A.unique([a, b]).length, 2);
});
test('structural equality: different symbols with identical descriptions are different keys', () => {
  assert.equal(A.unique([{ [Symbol('x')]: 1 }, { [Symbol('x')]: 1 }]).length, 2);
});
test('structural equality: invalid Dates compare equal and decorated Dates remain distinguishable', () => {
  assert.equal(A.unique([new Date(NaN), new Date(NaN)]).length, 1);
  assert.equal(A.unique([new Date(0), new Date(1)]).length, 2);
  const a = new Date(0),
    b = new Date(0);

  a.label = 'a';
  b.label = 'b';
  assert.equal(A.unique([a, b]).length, 2);
});
test('structural equality: RegExp source flags lastIndex and own properties all participate', () => {
  const a = /a/g,
    b = /a/g;

  assert.equal(A.unique([a, b]).length, 1);
  b.lastIndex = 1;
  assert.equal(A.unique([a, b]).length, 2);
  assert.equal(A.unique([/a/g, /a/i, /b/g]).length, 3);
  const c = /a/g;

  c.label = 'decorated';
  assert.equal(A.unique([a, c]).length, 2);
});
test('structural equality: array extra properties, holes and explicit undefined are distinct', () => {
  const a = [1],
    b = [1];

  a.extra = 2;
  assert.equal(A.unique([a, b]).length, 2);
  assert.equal(A.unique([[undefined], new Array(1), []]).length, 3);
});
test('structural equality: same null prototypes match but foreign prototypes remain distinct', () => {
  const a = Object.assign(Object.create(null), { x: 1 }),
    b = Object.assign(Object.create(null), { x: 1 });

  assert.equal(A.unique([a, b, { x: 1 }]).length, 2);
  const foreign = vm.runInNewContext('({ x: 1 })');

  assert.equal(A.unique([{ x: 1 }, foreign]).length, 2);
});
test('structural equality: mutual cycles and shared-reference direction are preserved', () => {
  const a = {},
    b = {};

  a.next = b;
  b.next = a;
  const c = {},
    d = {};

  c.next = d;
  d.next = c;
  const self = {};

  self.next = self;
  assert.equal(A.unique([a, c, self]).length, 2);
  const shared = {};

  assert.equal(
    A.unique([
      [shared, shared],
      [{}, {}]
    ]).length,
    2
  );
  assert.equal(
    A.unique([
      [{}, {}],
      [shared, shared]
    ]).length,
    2
  );
});
test('structural equality: custom comparator receives retained representative first and short circuits', () => {
  const a = { id: 1 },
    b = { id: 2 },
    c = { id: 1 },
    pairs = [];

  assert.deepEqual(
    A.unique([a, b, c], (left, right) => {
      pairs.push([left, right]);

      return left.id === right.id;
    }),
    [a, b]
  );
  assert.deepEqual(pairs, [
    [a, b],
    [a, c]
  ]);
});
test('structural equality: getters and prototype traps propagate original errors', () => {
  const error = new Error('equality');
  const getter = {
    get x() {
      throw error;
    }
  };

  assert.throws(
    () => A.unique([getter, { x: 1 }]),
    (e) => e === error
  );
  const proxy = new Proxy(
    {},
    {
      getPrototypeOf() {
        throw error;
      }
    }
  );

  assert.throws(
    () => A.unique([proxy, {}]),
    (e) => e === error
  );
});
test('structural equality: symbols, NaN, signed zeros and BigInt preserve first representatives', () => {
  const symbol = Symbol('x');
  const source = [-0, 0, NaN, NaN, 0n, 0n, symbol, symbol, Symbol('x')];
  const result = A.unique(source);

  assert.equal(result.length, 5);
  assert.ok(Object.is(result[0], -0));
  assert.ok(Number.isNaN(result[1]));
  assert.equal(result[2], 0n);
  assert.equal(result[3], symbol);
  assert.notEqual(result[4], symbol);
});
test('flat: finite cycles terminate at the requested depth without losing cycle references', () => {
  const a = [1];

  a.push(a);
  assert.deepEqual(A.flat(a, 2), [1, 1, 1, a]);
  assert.equal(A.flat(a, 0)[1], a);
});
test('flat: indirect cycles throw at infinite depth, but repeated completed branches are allowed', () => {
  const a = [],
    b = [a];

  a.push(b);
  assert.throws(() => A.flat(a, Infinity), RangeError);
  const branch = [, [1, 2]];

  assert.deepEqual(A.flat([branch, branch], Infinity), [1, 2, 1, 2]);
});
test('flat: each nested frame captures its own length before indexed getters run', () => {
  const child = [1, 2];

  Object.defineProperty(child, '0', {
    get() {
      child.push(3);

      return 1;
    }
  });
  assert.deepEqual(A.flat([child], Infinity), [1, 2]);
});
test('flat: flattening observes deletions and new in-range values from earlier getters', () => {
  const a = [1, , 3];

  Object.defineProperty(a, '0', {
    get() {
      a[1] = [2];
      delete a[2];

      return 1;
    }
  });
  assert.deepEqual(A.flat(a), [1, 2]);
});
test('flat: arrays with spreadability disabled still flatten but spreadable records do not', () => {
  const a = [1];

  a[Symbol.isConcatSpreadable] = false;
  const record = { 0: 2, length: 1, [Symbol.isConcatSpreadable]: true };

  assert.deepEqual(A.flat([a, record]), [1, record]);
});
test('iterator: a thrown element getter does not advance the cursor', () => {
  const error = new Error('read');
  let reads = 0;
  const a = {
    length: 1,
    get 0() {
      if (reads++ === 0) throw error;

      return 4;
    }
  };
  const iterator = A.iterator(a);

  assert.throws(
    () => iterator.next(),
    (e) => e === error
  );
  assert.equal(iterator.hasNext(), true);
  assert.deepEqual(iterator.next(), { value: 4, done: false });
  assert.deepEqual(iterator.next(), { value: undefined, done: true });
});
test('iterator: next and hasNext remain callable when detached and completion is sticky', () => {
  const a = [1],
    it = A.iterator(a),
    next = it.next,
    hasNext = it.hasNext;

  assert.equal(hasNext(), true);
  assert.equal(hasNext(), true);
  assert.deepEqual(next(), { value: 1, done: false });
  assert.equal(hasNext(), false);
  a.push(2);
  assert.deepEqual(next(), { value: undefined, done: true });
  a[0] = 9;
  assert.equal(hasNext(), false);
});
test('iterator: read-only holes produce explicit undefined and large strides end safely', () => {
  assert.deepEqual([...A.iterator([, undefined, 3])], [undefined, undefined, 3]);
  assert.deepEqual([...A.iterator([1, 2, 3], 0, 3, Number.MAX_SAFE_INTEGER)], [1]);
  assert.deepEqual([...A.iterator([1, 2, 3], 2, -1, -Number.MAX_SAFE_INTEGER)], [3]);
  assert.deepEqual([...A.iterator([], -1, -1, -1)], []);
});
