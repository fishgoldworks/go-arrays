'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

test('removal: removeAt snapshots an array-form request count before reading requests', () => {
  const requests = [0];
  let lengthReads = 0;
  let indexReads = 0;
  const proxy = new Proxy(requests, {
    get(target, key, receiver) {
      if (key === 'length') lengthReads++;
      if (/^(0|[1-9][0-9]*)$/.test(String(key))) {
        if (++indexReads > 8) assert.fail('unbounded live request traversal');
        target.push(0);
      }

      return Reflect.get(target, key, receiver);
    }
  });
  const values = [0, 1, 2];

  assert.equal(A.removeAt(values, proxy), values);
  assert.deepEqual(values, [1, 2]);
  assert.equal(indexReads, 1);
  assert.equal(lengthReads, 1);
  assert.equal(requests.length, 2);
});

test('removal: removal mutators bypass array-subclass species when no result array is exposed', () => {
  class Source extends Array {
    static get [Symbol.species]() {
      return assert.fail('species should not be consulted');
    }
  }
  const cases = [
    ['remove', [2], [1, 3]],
    ['removeLast', [2], [1, 3]],
    ['removeRange', [1, 2], [1, 3]]
  ];

  for (const [name, args, expected] of cases) {
    const values = new Source(1, 2, 3);
    const result = A[name](values, ...args);

    assert.equal(result, values);
    assert.deepEqual(Array.from(values), expected);
  }
});

test('removal: range removal preserves sparse positions without splice allocation', () => {
  const values = [0, , 2, , 4];

  A.removeRange(values, 1, 3);
  assert.equal(values.length, 3);
  assert.equal(1 in values, false);
  assert.deepEqual(values, [0, , 4]);
});

test('removal: index-list consumers validate a proxied request length before reading positions', () => {
  for (const name of ['pick', 'removeAt']) {
    let indexReads = 0;
    const indexes = new Proxy([], {
      get(target, key, receiver) {
        if (key === 'length') {
          return Infinity;
        }

        if (/^(0|[1-9][0-9]*)$/.test(String(key))) {
          indexReads++;
          if (indexReads > 4) assert.fail(`${name} traversed an invalid request length`);

          return 0;
        }

        return Reflect.get(target, key, receiver);
      }
    });

    assert.throws(() => (name === 'pick' ? A.pick([1], indexes) : A.removeAt([1], indexes)), TypeError);
    assert.equal(indexReads, 0);
  }
});
