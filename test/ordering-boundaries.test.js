'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

test('orderBy invokes selectors without reading their call property', () => {
  const source = [2, 1];
  let calls = 0;

  function select(value, index, original) {
    assert.equal(this, source);
    assert.equal(original, source);
    assert.equal(source[index], value);
    calls++;

    return value;
  }

  Object.defineProperty(select, 'call', {
    get() {
      return assert.fail('read select.call');
    }
  });
  assert.deepEqual(A.orderBy(source, [{ select }]), [1, 2]);
  assert.equal(calls, 2);
});
for (const kind of ['setter', 'readonly', 'getter']) {
  test('orderBy private caches bypass inherited numeric ' + kind + ' slots', () => {
    const source = [2, 1],
      rules = [{ select: (x) => x }];
    const previous = Object.getOwnPropertyDescriptor(Array.prototype, '0');
    let intercepted = 0,
      result,
      error;
    const descriptor =
      kind === 'setter'
        ? {
            set() {
              intercepted++;
            }
          }
        : kind === 'getter'
          ? {
              get() {
                intercepted++;

                return 'wrong';
              }
            }
          : { value: 'wrong', writable: false };

    Object.defineProperty(Array.prototype, '0', { ...descriptor, configurable: true });
    try {
      result = A.orderBy(source, rules);
    } catch (caught) {
      error = caught;
    } finally {
      if (previous) Object.defineProperty(Array.prototype, '0', previous);
      else delete Array.prototype[0];
    }

    assert.equal(error, undefined);
    assert.equal(intercepted, 0);
    assert.deepEqual(result, [1, 2]);
  });
}

test('orderBy invokes comparators with undefined receiver and preserves bound comparators', () => {
  const source = [2, 1];

  function compare(a, b) {
    assert.equal(this, undefined);

    return a - b;
  }

  assert.deepEqual(A.orderBy(source, [{ select: (x) => x, compare }]), [1, 2]);
  const receiver = { direction: -1 };

  function bound(a, b) {
    assert.equal(this, receiver);

    return (a - b) * this.direction;
  }

  assert.deepEqual(A.orderBy(source, [{ select: (x) => x, compare: bound.bind(receiver) }]), [2, 1]);
});
