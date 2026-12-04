'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

// Independent bounded enumeration. A hole is a positional token, never conflated
// with undefined. References below do not call other go-arrays functions.
const HOLE = Symbol('hole');

function enumerate(alphabet, maximum) {
  const result = [[]];
  let layer = [[]];

  for (let length = 1; length <= maximum; length++) {
    const next = [];

    for (const previous of layer) for (const value of alphabet) next.push([...previous, value]);
    result.push(...next);
    layer = next;
  }

  return result;
}

function materialize(tokens) {
  const result = new Array(tokens.length);

  tokens.forEach((value, index) => {
    if (value !== HOLE) result[index] = value;
  });

  return result;
}

const states = enumerate([HOLE, undefined, 0, 1], 3); // 85 distinct arrays.
const bounds = [undefined, -5, -1, -0, 0, 1, 3, 5];
const casesPerRange = states.length * bounds.length ** 2;

for (const operation of ['copy', 'removeRange', 'retainRange', 'fill']) {
  test(`finite model: ${operation} agrees on ${casesPerRange} sparse range combinations`, () => {
    let count = 0;

    for (const state of states)
      for (const from of bounds)
        for (const to of bounds) {
          const source = materialize(state),
            input = materialize(state);
          let expected;

          if (operation === 'copy' || operation === 'retainRange') expected = source.slice(from, to);
          else if (operation === 'fill') expected = source.fill(9, from, to);
          else {
            const start = from === undefined ? 0 : source.slice(0, from).length;
            const end = to === undefined ? source.length : source.slice(0, to).length;
            const tokens = state.slice();

            tokens.splice(start, Math.max(end - start, 0));
            expected = materialize(tokens);
          }

          const actual = operation === 'fill' ? A.fill(input, 9, from, to) : A[operation](input, from, to);

          assert.deepEqual(actual, expected);
          if (operation !== 'copy') assert.equal(actual, input);
          else assert.deepEqual(input, materialize(state));
          count++;
        }

    assert.equal(count, casesPerRange);
  });
}

test('finite model: move agrees with positional token relocation for all short sparse arrays and signed index pairs', () => {
  let cases = 0;

  for (const state of states)
    for (let from = 0; from < state.length; from++)
      for (let to = 0; to < state.length; to++) {
        const expected = state.slice();
        const [token] = expected.splice(from, 1);

        expected.splice(to, 0, token);
        for (const fromArg of [from, from - state.length])
          for (const toArg of [to, to - state.length]) {
            const input = materialize(state);

            assert.equal(A.move(input, fromArg, toArg), input);
            assert.deepEqual(input, materialize(expected));
            cases++;
          }
      }

  assert.equal(cases, 2576);
});
test('finite model: removeAt agrees with original-position selection for all short sparse arrays and every removal subset', () => {
  let cases = 0;

  for (const state of states)
    for (let mask = 0; mask < 2 ** state.length; mask++) {
      const indices = [],
        kept = [];

      for (let i = 0; i < state.length; i++) {
        if (mask & (2 ** i)) indices.push(i, i - state.length, i);
        else kept.push(state[i]);
      }

      indices.reverse();
      indices.push(99, -99);
      const input = materialize(state),
        originalIndexes = indices.slice();

      assert.deepEqual(A.removeAt(input, indices), materialize(kept));
      assert.deepEqual(indices, originalIndexes);
      cases++;
    }

  assert.equal(cases, 585);
});
test('finite model: insertion preserves original positions and densifies supplied sparse values', () => {
  const supplied = [[], [7], [HOLE, 8], [undefined, 9]];
  let cases = 0;

  for (const state of states)
    for (const boundary of bounds.filter((x) => x !== undefined))
      for (const extra of supplied) {
        const source = materialize(state),
          start = source.slice(0, boundary).length;
        const expectedTokens = state.slice();

        expectedTokens.splice(start, 0, ...extra.map((x) => (x === HOLE ? undefined : x)));
        assert.deepEqual(A.insertAll(materialize(state), boundary, materialize(extra)), materialize(expectedTokens));
        assert.deepEqual(
          A.insert(materialize(state), boundary, ...extra.map((x) => (x === HOLE ? undefined : x))),
          materialize(expectedTokens)
        );
        cases++;
      }

  assert.equal(cases, 2380);
});
function literalSubarrayReference(array, subarray, from, reversed) {
  if (subarray.length === 0) {
    return from === undefined ? (reversed ? array.length : 0) : array.slice(0, from).length;
  }

  const hits = [];

  for (let i = 0; i + subarray.length <= array.length; i++) {
    let equal = true;

    for (let j = 0; j < subarray.length; j++)
      if (array[i + j] !== subarray[j]) {
        equal = false;
        break;
      }

    if (equal) hits.push(i);
  }

  if (reversed) {
    const end = from === undefined ? array.length - 1 : from < 0 ? array.length + from : from;

    return hits.filter((i) => i <= end).pop() ?? -1;
  }

  const start = from === undefined ? 0 : array.slice(0, from).length;

  return hits.find((i) => i >= start) ?? -1;
}

for (const name of ['indexOfSub', 'lastIndexOfSub']) {
  test(`finite model: ${name} agrees on 14280 sparse pattern-boundary combinations`, () => {
    const patterns = enumerate([HOLE, undefined, 0, 1], 2);
    let cases = 0;

    for (const state of states)
      for (const pattern of patterns)
        for (const from of bounds) {
          const source = materialize(state),
            sub = materialize(pattern);

          assert.equal(
            A[name](source, sub, from),
            literalSubarrayReference(source, sub, from, name === 'lastIndexOfSub')
          );
          cases++;
        }

    assert.equal(cases, 14280);
  });
}

function bagReference(name, left, right) {
  if (name === 'diff' || name === 'intersect') {
    const available = right.slice(),
      result = [];

    for (const value of left) {
      const match = available.findIndex((x) => x === value);

      if (match >= 0) available.splice(match, 1);
      if (match >= 0 === (name === 'intersect')) result.push(value);
    }

    return result;
  }

  // Later inputs contribute their earliest required extra occurrences, in their
  // source order (not the order of a frequency table).
  const result = left.slice(),
    encountered = [];

  for (const value of right) {
    const previous = left.filter((x) => x === value).length;
    const needed = right.filter((x) => x === value).length - previous;
    const added = encountered.filter((x) => x === value).length;

    if (value !== value || added < needed) {
      result.push(value);
      encountered.push(value);
    }
  }

  return result;
}

for (const name of ['diff', 'intersect', 'union']) {
  test(`finite model: ${name} agrees on 7225 short sparse multiset pairs`, () => {
    let cases = 0;

    for (const state of states)
      for (const other of states) {
        const a = materialize(state),
          b = materialize(other);

        assert.deepEqual(A[name](a, b), bagReference(name, Array.from(a), Array.from(b)));
        assert.deepEqual(a, materialize(state));
        assert.deepEqual(b, materialize(other));
        cases++;
      }

    assert.equal(cases, 7225);
  });
}

test('finite model: compound ordering is a stable permutation for 625 key combinations and all directions', () => {
  const values = [null, undefined, NaN, 0, 1];
  let cases = 0;

  for (const keys of enumerate(values, 4).filter((x) => x.length === 4)) {
    const rows = keys.map((key, i) => ({ key, i }));

    for (const order of ['asc', 'desc'])
      for (const nulls of ['first', 'last']) {
        const present = rows.filter((x) => x.key != null && !Number.isNaN(x.key));
        const absent = rows.filter((x) => x.key == null || Number.isNaN(x.key));

        present.sort((a, b) => (order === 'asc' ? a.key - b.key : b.key - a.key) || a.i - b.i);
        const expected = nulls === 'first' ? [...absent, ...present] : [...present, ...absent];

        assert.deepEqual(A.orderBy(rows, [{ select: (x) => x.key, order, nulls }]), expected);
        cases++;
      }
  }

  assert.equal(cases, 2500);
});
