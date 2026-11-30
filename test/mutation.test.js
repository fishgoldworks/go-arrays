'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

for (const [name, input, args, expected] of [
  ['append', [1], [2, 3], [1, 2, 3]],
  ['append', [1], [], [1]],
  ['appendAll', [1], [[2, 3]], [1, 2, 3]],
  ['appendAll', [1], [2], [1, 2]],
  ['insert', [1, 3], [1, 2], [1, 2, 3]],
  ['insert', [1, 3], [-1, 2], [1, 2, 3]],
  ['insert', [1], [99, 2], [1, 2]],
  ['insertAll', [1, 4], [1, [2, 3]], [1, 2, 3, 4]],
  ['insertAll', [1], [0, 9], [9, 1]],
  ['insertAll', [1], [0, []], [1]],
  ['removeAt', [0, 1, 2, 3], [1, 3], [0, 2]],
  ['removeAt', [0, 1, 2], [[-1, 2]], [0, 1]],
  ['removeAt', [0, 1, 2], [[99, -99]], [0, 1, 2]],
  ['removeAt', [1], [], [1]],
  ['remove', [1, 2, 1], [1], [2, 1]],
  ['removeLast', [1, 2, 1], [1], [1, 2]],
  ['removeAll', [1, 2, 1], [1], [2]],
  ['removeAll', [1, 2, 1], [1, 1], [1, 2]],
  ['removeAll', [1, 2, 3], [[1, 3]], [2]],
  ['remove', [1], [9], [1]],
  ['removeLast', [1], [9], [1]],
  ['removeAll', [1], [9], [1]],
  ['removeRange', [0, 1, 2, 3], [1, 3], [0, 3]],
  ['removeRange', [0, 1, 2], [-2], [0]],
  ['removeRange', [0, 1, 2], [2, 1], [0, 1, 2]],
  ['removeRange', [1, 2], [], []],
  ['retainRange', [0, 1, 2, 3], [1, 3], [1, 2]],
  ['retainRange', [0, 1, 2], [-2], [1, 2]],
  ['retainRange', [0, 1, 2], [2, 1], []],
  ['retainRange', [1], [], [1]],
  ['retainAll', [0, 1, 2, 3], [(n) => n % 2, 2], [3]],
  ['retainAll', [1, 2, 3], [() => true], [1, 2, 3]],
  ['replace', [1, 2, 1], [1, 9], [9, 2, 1]],
  ['replaceLast', [1, 2, 1], [1, 9], [1, 2, 9]],
  ['replaceAll', [1, 2, 1], [1, 9], [9, 2, 9]],
  ['replace', [1], [9, 2], [1]],
  ['replaceLast', [1], [9, 2], [1]],
  ['replaceAll', [1], [9, 2], [1]],
  ['fill', [0, 1, 2, 3], [9, -2], [0, 1, 9, 9]],
  ['fill', [1, 2], [9, 2, 0], [1, 2]],
  ['reverse', [1, 2, 3], [], [3, 2, 1]],
  ['sort', [3, 1, 2], [(a, b) => a - b], [1, 2, 3]]
])
  test(`${name} ${JSON.stringify(input)} with ${String(args)}`, () => {
    assert.equal(A[name](input, ...args), input);
    assert.deepEqual(input, expected);
  });

test('insertAll snapshots a self-aliased source', () => {
  const input = [1, 2, 3];

  assert.deepEqual(A.insertAll(input, 1, input), [1, 1, 2, 3, 2, 3]);
});
test('index validation completes before removeAt mutates the array', () => {
  const input = [1, 2, 3];

  assert.throws(() => A.removeAt(input, [1, 2.5]), RangeError);
  assert.deepEqual(input, [1, 2, 3]);
});
test('removeAt preserves holes while compacting', () => {
  assert.deepEqual(A.removeAt([0, , 2, , 4], [0, 2]), [, , 4]);
});
test('retention preserves selected holes', () => {
  assert.deepEqual(
    A.retainAll([1, , 3], (_, i) => i === 1),
    new Array(1)
  );
});
test('insertion preserves holes in the original array', () => {
  assert.deepEqual(A.insertAll([, 3], 1, [2]), [, 2, 3]);
});
test('removeAt accepts frozen index lists without changing them', () => {
  assert.deepEqual(A.removeAt([0, 1, 2], Object.freeze([2, 0])), [1]);
});
for (const name of ['replace', 'replaceLast', 'replaceAll']) {
  test(`${name} binds replacement callbacks and uses source indexes`, () => {
    const input = [1, 2, 3];

    A[name](
      input,
      (v) => v > 1,
      function (value, index, array) {
        assert.equal(this, input);
        assert.equal(array, input);

        return value + index;
      }
    );
    assert.deepEqual(input, name === 'replace' ? [1, 3, 3] : name === 'replaceLast' ? [1, 2, 5] : [1, 3, 5]);
  });
  test(`${name} does not recreate removed positions after a replacement callback shrinks the array`, () => {
    const input = [1];

    A[name](input, 1, () => {
      input.length = 0;

      return 9;
    });
    assert.deepEqual(input, []);
  });
}

test('shuffle preserves elements and array identity', (t) => {
  t.mock.method(Math, 'random', () => 0);
  const input = [1, 2, 3, 4];

  assert.equal(A.shuffle(input), input);
  assert.deepEqual(input, [2, 3, 4, 1]);
});
test('shuffle preserves sparse array holes', (t) => {
  t.mock.method(Math, 'random', () => 0);
  const input = [, 2, 3];

  A.shuffle(input);
  assert.equal(Object.keys(input).length, 2);
  assert.deepEqual(input, [2, 3, ,]);
});
