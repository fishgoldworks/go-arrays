'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

// These tests modify one intrinsic slot only while a synchronous operation runs.
// Always restore it before assertions or the test runner can use an Array.
function withResultPrototypeSlot(descriptor, operation) {
  const previous = Object.getOwnPropertyDescriptor(Array.prototype, '0');

  try {
    Object.defineProperty(Array.prototype, '0', { configurable: true, ...descriptor });

    return operation();
  } finally {
    if (previous) Object.defineProperty(Array.prototype, '0', previous);
    else delete Array.prototype[0];
  }
}

const operations = {
  toArray: (input) => A.toArray(input),
  pick: (input) => A.pick(input, [0, 1]),
  chunk: (input) => A.chunk(input, 1),
  concat: (input) => A.concat(input, ['last'])
};

for (const [name, operation] of Object.entries(operations)) {
  for (const kind of ['setter', 'getter-only', 'readonly-data']) {
    test(`${name}: materializes own result slots despite inherited ${kind}`, () => {
      const first = { id: 1 };
      const input = { 0: first, 1: undefined, length: 2 };
      let calls = 0;
      const descriptor =
        kind === 'readonly-data'
          ? { value: 'inherited', writable: false }
          : {
              get() {
                return 'inherited';
              },
              ...(kind === 'setter'
                ? {
                    set() {
                      calls++;
                    }
                  }
                : {})
            };
      const result = withResultPrototypeSlot(descriptor, () => operation(input));
      const expected =
        name === 'chunk' ? [[first], [undefined]] : name === 'concat' ? [first, undefined, 'last'] : [first, undefined];

      assert.deepEqual(result, expected);
      assert.equal(calls, 0);
      assert.equal(Object.getPrototypeOf(result), Array.prototype);
      assert.deepEqual(Object.getOwnPropertyDescriptor(result, '0'), {
        value: result[0],
        writable: true,
        enumerable: true,
        configurable: true
      });
      if (name === 'chunk') {
        for (const batch of result) {
          assert.equal(Object.getPrototypeOf(batch), Array.prototype);
          assert.ok(Object.hasOwn(batch, 0));
        }

        assert.equal(result[0][0], first);
      } else assert.equal(result[0], first);
    });
  }
}

test('copy: inherited output properties remain a valid-use control', () => {
  const result = withResultPrototypeSlot({ value: 'inherited', writable: false }, () =>
    A.copy({ 0: 'own', length: 1 })
  );

  assert.deepEqual(result, ['own']);
  assert.ok(Object.hasOwn(result, 0));
});
test('conversion: getter-created output setters do not lose captured values', () => {
  for (const operation of Object.values(operations)) {
    let calls = 0;
    const previous = Object.getOwnPropertyDescriptor(Array.prototype, '0');
    let result;
    const input = {
      length: 2,
      get 0() {
        Object.defineProperty(Array.prototype, '0', {
          configurable: true,
          set() {
            calls++;
          }
        });

        return 'first';
      },
      1: 'second'
    };

    try {
      result = operation(input);
    } finally {
      if (previous) Object.defineProperty(Array.prototype, '0', previous);
      else delete Array.prototype[0];
    }

    assert.equal(calls, 0);
    assert.ok(Object.hasOwn(result, 0));
    assert.equal(Array.isArray(result[0]) ? result[0][0] : result[0], 'first');
  }
});
test('chunk: distinct batches preserve holes and source identities', () => {
  const value = {};
  const source = Object.assign(Object.create(null), { 1: value, 3: undefined, length: 5 });
  const result = A.chunk(source, 2);

  assert.deepEqual(result, [[, value], [, undefined], new Array(1)]);
  assert.notEqual(result[0], result[1]);
  assert.equal(result[0][1], value);
});
test('concat: optional and nonboolean flags follow native spreading', () => {
  const array = [2];

  array[Symbol.isConcatSpreadable] = false;
  assert.deepEqual(A.concat([1], array), [1, array]);
  for (const flag of [true, 1, 'yes', 1n, Symbol('yes'), {}]) {
    const source = { 0: 'value', length: 1, [Symbol.isConcatSpreadable]: flag };

    assert.deepEqual(A.concat([], source), ['value']);
  }

  for (const flag of [false, 0, '', 0n, null, undefined, NaN]) {
    const source = { 0: 'value', length: 1, [Symbol.isConcatSpreadable]: flag };

    assert.deepEqual(A.concat([], source), [source]);
  }
});
test('asArray: structural array-like input may be an actual array or a wrapped record', () => {
  const actual = Object.freeze([2]);
  const record = { 0: 2, length: 1 };

  assert.equal(A.asArray(actual), actual);
  assert.deepEqual(A.asArray(record), [record]);
  assert.equal(A.asArray(...[actual]), actual);
  assert.deepEqual(A.asArray(...[record]), [record]);
});
