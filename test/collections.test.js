'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

test('asArray handles zero, one and many values and retains array identity', () => {
  assert.deepEqual(A.asArray(), []);
  assert.deepEqual(A.asArray(undefined), [undefined]);
  assert.deepEqual(A.asArray(1, 2), [1, 2]);
  const array = [1];

  assert.equal(A.asArray(array), array);
  const foreign = vm.runInNewContext('[1, 2]');

  assert.equal(A.asArray(foreign), foreign);
});
test('toArray creates an independent shallow copy', () => {
  const item = {};
  const input = [item];
  const result = A.toArray(input);

  assert.notEqual(input, result);
  assert.equal(result[0], item);
  assert.deepEqual(A.toArray('ab'), ['a', 'b']);
  assert.deepEqual(A.toArray({ 0: 1, length: 1 }), [1]);
  assert.deepEqual(A.toArray(new Uint8Array([1, 2])), [1, 2]);
});
test('copy follows normalized half-open ranges and preserves holes', () => {
  assert.deepEqual(A.copy([0, 1, 2, 3], -3, -1), [1, 2]);
  assert.deepEqual(A.copy([1, , 3]), [1, , 3]);
  assert.deepEqual(A.copy([1], 3), []);
});
test('concat supports scalars, arrays, holes and an empty call', () => {
  assert.deepEqual(A.concat(), []);
  assert.deepEqual(A.concat([1], [2], 3), [1, 2, 3]);
  assert.deepEqual(A.concat([1], [, 3]), [1, , 3]);
});
test('pick keeps requested order and duplicates, resolves negative indexes', () => {
  assert.deepEqual(A.pick([0, 1, 2], [2, 0, -1, 9]), [2, 0, 2, undefined]);
  assert.throws(() => A.pick([1], [0.5]), RangeError);
});
for (const name of ['map', 'filter', 'forEach']) {
  test(`${name} skips holes and snapshots length`, () => {
    const input = [1, , 3];
    const seen = [];
    const result = A[name](input, function (value, i, source) {
      assert.equal(this, input);
      assert.equal(source, input);
      seen.push(i);
      input.push(9);

      return value * 2;
    });

    assert.deepEqual(seen, [0, 2]);
    if (name === 'map') assert.deepEqual(result, [2, , 6]);
    if (name === 'filter') assert.deepEqual(result, [1, 3]);
    if (name === 'forEach') assert.equal(result, input);
  });
  test(`${name} rejects non-functions even on an empty array`, () => assert.throws(() => A[name]([], 1), TypeError));
}

test('filter captures the matched value before callback mutation', () => {
  const input = [1];

  assert.deepEqual(
    A.filter(input, () => {
      input[0] = 2;

      return true;
    }),
    [1]
  );
});

test('flat handles zero, finite and infinite depth and sparse levels', () => {
  const input = [1, [2, [, [3]]]];

  assert.deepEqual(A.flat(input, 0), input);
  assert.deepEqual(A.flat(input), [1, 2, [, [3]]]);
  assert.deepEqual(A.flat(input, 2), [1, 2, [3]]);
  assert.deepEqual(A.flat(input, Infinity), [1, 2, 3]);
});
test('flat supports deep nesting without recursive call-stack growth', () => {
  let input = [1];

  for (let i = 0; i < 20_000; i++) input = [input];
  assert.deepEqual(A.flat(input, Infinity), [1]);
});
test('flat rejects infinite cyclic flattening but permits finite-depth cycles', () => {
  const cycle = [];

  cycle.push(cycle);
  assert.throws(() => A.flat(cycle, Infinity), RangeError);
  assert.equal(A.flat(cycle, 1)[0], cycle);
  const shared = [1];

  assert.deepEqual(A.flat([shared, shared], Infinity), [1, 1]);
});
for (const depth of [-1, NaN, 0.5, '1', null])
  test(`flat rejects invalid depth ${String(depth)}`, () => assert.throws(() => A.flat([], depth)));

test('iterator implements manual and iterable protocols', () => {
  const it = A.iterator([0, 1, 2, 3], 1, 4, 2);

  assert.equal(it[Symbol.iterator](), it);
  assert.equal(it.hasNext(), true);
  assert.deepEqual(it.next(), { value: 1, done: false });
  assert.deepEqual(it.next(), { value: 3, done: false });
  assert.equal(it.hasNext(), false);
  assert.deepEqual(it.next(), { value: undefined, done: true });
  assert.deepEqual(it.next(), { value: undefined, done: true });
});
test('iterator supports descending absolute bounds with exclusive -1 sentinel', () => {
  assert.deepEqual([...A.iterator([1, 2, 3], 2, -1)], [3, 2, 1]);
  assert.deepEqual([...A.iterator([1, 2], 1, 1)], []);
  assert.deepEqual([...A.iterator([])], []);
});
test('iterator snapshots bounds but observes value changes', () => {
  const input = [1, 2];
  const it = A.iterator(input);

  input.push(3);
  input[1] = 9;
  assert.deepEqual([...it], [1, 9]);
});
for (const args of [
  [0, 2, -1],
  [1, -1, 1],
  [0, 2, 0],
  [-2, 2],
  [0, 9],
  [0, 2, 0.5]
]) {
  test(`iterator rejects invalid configuration ${args}`, () =>
    assert.throws(() => A.iterator([1, 2], ...args), RangeError));
}

test('multiset union keeps maximum multiplicities in encounter order', () => {
  assert.deepEqual(A.union([1, 1, 2], [2, 2, 3]), [1, 1, 2, 2, 3]);
});
test('multiset intersection keeps minimum multiplicities in first-input order', () => {
  assert.deepEqual(A.intersect([2, 1, 2, 1], [1, 2, 2], [2, 1]), [2, 1]);
});
test('multiset difference subtracts occurrences, not all equal values', () => {
  assert.deepEqual(A.diff([1, 1, 2, 3], [1], [3]), [1, 2]);
});
for (const name of ['union', 'intersect', 'diff']) {
  test(`${name} handles zero and one inputs without mutating them`, () => {
    assert.deepEqual(A[name](), []);
    const input = [2, 1, 2];

    assert.deepEqual(A[name](input), input);
    assert.notEqual(A[name](input), input);
  });
  test(`${name} validates all inputs even if an earlier one is empty`, () =>
    assert.throws(() => A[name]([], null), TypeError));
}

test('multisets use strict identity including function and array values', () => {
  const x = [1],
    fn = () => {};

  const input = [x, x, fn];

  assert.deepEqual(A.intersect(input, [x, fn]), [x, fn]);
  assert.deepEqual(A.diff(input, [x]), [x, fn]);
  assert.deepEqual(A.union([x], [x, x, fn]), [x, x, fn]);
});
test('multisets retain strict NaN and signed-zero semantics', () => {
  assert.deepEqual(A.union([NaN], [NaN]), [NaN, NaN]);
  assert.deepEqual(A.intersect([NaN], [NaN]), []);
  assert.deepEqual(A.diff([NaN], [NaN]), [NaN]);
  assert.equal(A.union([-0], [+0]).length, 1);
});

test('union uses the earliest extra occurrences from each later input', () => {
  assert.deepEqual(A.union([1], [1, 2, 1]), [1, 1, 2]);
});
