'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

const forward = [
  'indexOf',
  'contains',
  'find',
  'findIndex',
  'findAll',
  'findAllIndexes',
  'search',
  'searchAll',
  'count'
];
const backward = ['lastIndexOf', 'findLast', 'findLastIndex', 'searchLast'];

function expectation(name, indexes, values) {
  const first = indexes[0];

  if (name === 'contains') {
    return first !== undefined;
  }

  if (name === 'count') {
    return indexes.length;
  }

  if (name === 'findAllIndexes') {
    return indexes;
  }

  if (name === 'findAll') {
    return indexes.map((i) => values[i]);
  }

  if (name === 'searchAll') {
    return indexes.map((i) => ({ value: values[i], index: i }));
  }

  if (/^(find|findLast)$/.test(name)) {
    return first === undefined ? undefined : values[first];
  }

  if (/^search/.test(name)) {
    return first === undefined ? undefined : { value: values[first], index: first };
  }

  return first ?? -1;
}

const bounds = [undefined, -Number.MAX_SAFE_INTEGER, -5, -4, -1, -0, 1, 3, 4, Number.MAX_SAFE_INTEGER];

for (const name of [...forward, ...backward]) {
  test(`search matrix: ${name} handles every boundary class`, () => {
    const values = [2, 1, 2, 2];

    for (const from of bounds) {
      const start = from === undefined ? (backward.includes(name) ? 3 : 0) : from < 0 ? values.length + from : from;
      const indices = [0, 2, 3].filter((i) => (backward.includes(name) ? i <= start : i >= start));

      if (backward.includes(name)) indices.reverse();
      assert.deepEqual(A[name](values, 2, from), expectation(name, indices, values), `${name} from ${from}`);
    }
  });
  test(`search matrix: ${name} strict values distinguish falsey data, NaN and references`, () => {
    const object = {},
      fn = () => 1,
      symbol = Symbol('key');
    const values = [undefined, , null, false, '', -0, 0, 0n, NaN, object, fn, symbol];

    for (const target of [undefined, null, false, '', 0, 0n, NaN, object, {}, fn, () => 1, symbol, Symbol('key')]) {
      const indices = [];

      for (let i = 0; i < values.length; i++) if (i in values && values[i] === target) indices.push(i);
      if (backward.includes(name)) indices.reverse();
      const query = ['indexOf', 'lastIndexOf', 'contains'].includes(name) ? target : A.literal(target);

      assert.deepEqual(A[name](values, query), expectation(name, indices, values));
    }
  });
  test(`search matrix: ${name} reports malformed fromIndex even when empty`, () => {
    for (const from of [null, '1', false, 1n, Symbol('index'), {}])
      assert.throws(() => A[name]([], 1, from), TypeError);
    for (const from of [NaN, Infinity, -Infinity, 0.25, Number.MAX_SAFE_INTEGER + 1])
      assert.throws(() => A[name]([], 1, from), RangeError);
  });
}

for (const name of [
  'indexOf',
  'contains',
  'find',
  'findIndex',
  'search',
  'lastIndexOf',
  'findLast',
  'findLastIndex',
  'searchLast'
]) {
  test(`search early exit: ${name} does not read past its first match`, () => {
    const reversed = backward.includes(name);
    let reads = 0;
    const input = { length: 3 };

    Object.defineProperty(input, reversed ? 2 : 0, {
      get() {
        reads++;

        return 'match';
      }
    });
    Object.defineProperty(input, 1, {
      get() {
        return assert.fail('read past a match');
      }
    });
    const expected = expectation(name, [reversed ? 2 : 0], reversed ? [, , 'match'] : ['match']);

    assert.deepEqual(A[name](input, 'match'), expected);
    assert.equal(reads, 1);
  });
}

const predicateNames = [
  'find',
  'findIndex',
  'findLast',
  'findLastIndex',
  'findAll',
  'findAllIndexes',
  'search',
  'searchAll',
  'searchLast',
  'count'
];

for (const name of predicateNames) {
  test(`predicate matrix: ${name} visits deleted slots but not appended slots`, () => {
    const reverse = backward.includes(name);
    const a = [1, 2, 3],
      seen = [];

    A[name](a, function (value, i, source) {
      assert.equal(this, a);
      assert.equal(source, a);
      seen.push([i, value]);
      if (seen.length === 1) {
        delete a[1];
        a.push(4);
      }

      return false;
    });
    assert.deepEqual(
      seen,
      reverse
        ? [
            [2, 3],
            [1, undefined],
            [0, 1]
          ]
        : [
            [0, 1],
            [1, undefined],
            [2, 3]
          ]
    );
  });
  test(`predicate matrix: ${name} captures a value before its getter deletes the slot`, () => {
    const a = [1];

    Object.defineProperty(a, '0', {
      configurable: true,
      get() {
        delete a[0];

        return 1;
      }
    });
    assert.deepEqual(A[name](a, A.literal(1)), expectation(name, [0], [1]));
  });
  test(`predicate matrix: ${name} treats all truthy results as matches`, () => {
    for (const value of [1, -1, 'yes', {}, [], 1n, Symbol('truthy')]) {
      assert.deepEqual(
        A[name]([7], () => value),
        expectation(name, [0], [7])
      );
    }

    for (const value of [undefined, null, 0, -0, '', false, NaN, 0n]) {
      assert.deepEqual(
        A[name]([7], () => value),
        expectation(name, [], [7])
      );
    }
  });
}

for (const name of ['findAll', 'findAllIndexes', 'searchAll']) {
  test(`alternatives: ${name} snapshots outer list and short circuits by supplied order`, () => {
    const visits = [];
    const targets = [
      function (value) {
        visits.push(value);
        targets.length = 0;

        return value === 1;
      },
      2
    ];

    assert.deepEqual(A[name]([1, 2, 3], targets), expectation(name, [0, 1], [1, 2, 3]));
    assert.deepEqual(visits, [1, 2, 3]);
    assert.deepEqual(A[name]([1], [1, () => assert.fail('later alternative evaluated')]), expectation(name, [0], [1]));
  });
  test(`alternatives: ${name} handles empty, sparse and inherited alternatives`, () => {
    assert.deepEqual(A[name]([undefined, 1], new Array(2)), []);
    assert.deepEqual(A[name]([1, 2], []), []);
    const alternatives = new Array(1);

    Object.setPrototypeOf(alternatives, Object.assign(Object.create(Array.prototype), { 0: 2 }));
    assert.deepEqual(A[name]([1, 2], alternatives), expectation(name, [1], [1, 2]));
  });
}

for (const name of ['indexOfSub', 'lastIndexOfSub']) {
  test(`subarray matrix: ${name} empty patterns match normalized boundaries`, () => {
    for (const length of [0, 1, 4]) {
      const a = new Array(length).fill(1);

      for (const from of bounds) {
        let expected = from === undefined ? (name === 'indexOfSub' ? 0 : length) : from < 0 ? length + from : from;

        expected = Math.max(0, Math.min(expected, length));
        assert.equal(A[name](a, [], from), expected);
      }
    }
  });
  test(`subarray matrix: ${name} handles overlapping patterns and near-tail mismatches`, () => {
    assert.equal(A[name]([1, 1, 1, 1], [1, 1]), name === 'indexOfSub' ? 0 : 2);
    assert.equal(A[name]([1, 2, 1, 2, 1], [1, 2, 1]), name === 'indexOfSub' ? 0 : 2);
    assert.equal(A[name]([1, 2], [1, 2, 3]), -1);
    assert.equal(A[name]([1, 2, 1], [1, 2]), 0);
  });
  test(`subarray matrix: ${name} reads holes as undefined but never coerces values`, () => {
    const item = {},
      other = {};

    assert.equal(A[name]([, item, 1, undefined], [undefined, item]), 0);
    assert.equal(A[name]([, item], [, other]), -1);
    assert.equal(A[name]([NaN], [NaN]), -1);
    assert.equal(A[name]([-0], [0]), 0);
    assert.equal(A[name]([1], ['1']), -1);
    assert.equal(A[name]('ababa', 'aba'), name === 'indexOfSub' ? 0 : 2);
  });
  test(`subarray matrix: ${name} validates empty-source pattern configuration`, () => {
    for (const pattern of [null, undefined, {}, new Set(), { length: NaN }])
      assert.throws(() => A[name]([], pattern), TypeError);
    const error = new Error('pattern length');

    assert.throws(
      () =>
        A[name]([], {
          get length() {
            throw error;
          }
        }),
      (x) => x === error
    );
  });
}
