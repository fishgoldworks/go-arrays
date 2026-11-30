'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

function invoke(name, source, selector) {
  return name === 'includeBy'
    ? A[name](source, [1, 2], selector)
    : name === 'excludeBy'
      ? A[name](source, [], selector)
      : A[name](source, selector);
}

for (const name of ['uniqueBy', 'countBy', 'keyBy', 'groupBy', 'includeBy', 'excludeBy']) {
  test(name + ' invokes the selector without reading its call property', () => {
    const source = [1, 2];
    let calls = 0;

    function selector(value, index, original) {
      assert.equal(this, source);
      assert.equal(original, source);
      assert.equal(value, source[index]);
      calls++;

      return value;
    }

    Object.defineProperty(selector, 'call', {
      get() {
        return assert.fail('read selector.call');
      }
    });
    const result = invoke(name, source, selector);

    assert.equal(calls, 2);
    assert.equal(result instanceof Map ? result.size : result.length, 2);
  });
  test(name + ' preserves callable proxy and bound selector semantics', () => {
    const source = [1, 2];
    const receiver = {};
    let calls = 0;
    const selector = new Proxy(
      function (value) {
        assert.equal(this, receiver);

        return value;
      }.bind(receiver),
      {
        apply(target, thisArg, args) {
          assert.equal(thisArg, source);
          calls++;

          return Reflect.apply(target, thisArg, args);
        }
      }
    );

    invoke(name, source, selector);
    assert.equal(calls, 2);
  });
}

for (const name of ['uniqueBy', 'groupBy', 'includeBy', 'excludeBy']) {
  for (const kind of ['setter', 'readonly', 'getter']) {
    test(name + ' creates own output slots over inherited ' + kind + ' properties', () => {
      const source = [1, 2];
      const slot = name === 'groupBy' ? '1' : '0';
      const previous = Object.getOwnPropertyDescriptor(Array.prototype, slot);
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

                  return 99;
                }
              }
            : { value: 99, writable: false };

      Object.defineProperty(Array.prototype, slot, { ...descriptor, configurable: true });
      try {
        result = invoke(name, source, (value) => (name === 'groupBy' ? 0 : value));
      } catch (caught) {
        error = caught;
      } finally {
        if (previous) Object.defineProperty(Array.prototype, slot, previous);
        else delete Array.prototype[slot];
      }

      assert.equal(error, undefined);
      assert.equal(intercepted, 0);
      const values = name === 'groupBy' ? result.get(0) : result;

      assert.deepEqual(values, [1, 2]);
      assert.deepEqual(Object.getOwnPropertyDescriptor(values, slot), {
        value: source[slot],
        writable: true,
        enumerable: true,
        configurable: true
      });
    });
  }
}
