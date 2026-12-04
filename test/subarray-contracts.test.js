'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');
const root = process.env.ARRAYS_TEST_ROOT || path.resolve(__dirname, '..');

// Observe public property operations, not private loop variables. These fixtures
// also reject accidental iterator use, presence tests, coercion and writes.
function observed(value, label, events) {
  return new Proxy(value, {
    get(target, key, receiver) {
      events.push(`${label}.${String(key)}`);

      return Reflect.get(target, key, receiver);
    },
    has() {
      assert.fail('Subarray searches compare indexed values, not property presence.');
    },
    set() {
      assert.fail('A subarray search must not write its inputs.');
    },
    defineProperty() {
      assert.fail('A subarray search must not define input properties.');
    },
    deleteProperty() {
      assert.fail('A subarray search must not delete input properties.');
    }
  });
}

for (const name of ['indexOfSub', 'lastIndexOfSub']) {
  test(`${name}: exercises the requested module format`, async () => {
    const { pathToFileURL } = require('node:url');
    const esm = Boolean(globalThis[Symbol.for('go-arrays.test.esm')]);
    const file = path.join(
      root,
      esm && !process.env.ARRAYS_TEST_ROOT ? 'package' : '',
      esm ? 'esm' : 'src',
      name + (esm ? '.mjs' : '.js')
    );
    const leaf = esm ? (await import(pathToFileURL(file).href)).default : require(file);

    assert.equal(A[name], leaf);
  });

  test(`${name}: reads each length once and each compared source value before the pattern`, () => {
    const events = [];
    const source = observed([0, 1, 2, 9], 'source', events);
    const pattern = observed([1, 2], 'pattern', events);

    assert.equal(A[name](source, pattern), 1);
    assert.deepEqual(events, [
      'source.length',
      'pattern.length',
      name === 'indexOfSub' ? 'source.0' : 'source.2',
      'pattern.0',
      'source.1',
      'pattern.0',
      'source.2',
      'pattern.1'
    ]);
  });

  test(`${name}: impossible and empty patterns perform no indexed reads`, () => {
    for (const [sourceValues, patternValues, from, expected] of [
      [[1], [1, 2], undefined, -1],
      [[], [1], undefined, -1],
      [[1], [], undefined, name === 'indexOfSub' ? 0 : 1],
      [[1], [], 9, 1],
      [[1], [1], name === 'indexOfSub' ? 9 : -9, -1]
    ]) {
      const events = [];

      assert.equal(
        A[name](observed(sourceValues, 'source', events), observed(patternValues, 'pattern', events), from),
        expected
      );
      assert.deepEqual(events, ['source.length', 'pattern.length']);
    }
  });

  test(`${name}: validates fromIndex even when the result needs no comparisons`, () => {
    for (const [source, pattern] of [
      [[], []],
      [[], [1]],
      [[1], [1, 2]]
    ]) {
      for (const from of [null, '0', true, 0n, Symbol('index'), Object(0)]) {
        assert.throws(() => A[name](source, pattern, from), TypeError);
      }

      for (const from of [NaN, Infinity, -Infinity, 0.5, -0.5, Number.MAX_SAFE_INTEGER + 1]) {
        assert.throws(() => A[name](source, pattern, from), RangeError);
      }

      assert.equal(A[name](source, pattern, -0), pattern.length ? -1 : 0);
    }
  });

  test(`${name}: rejects invalid pattern lengths before reading indexed values`, () => {
    for (const length of [-1, 0.5, '1', null, undefined, NaN, Infinity, 0x100000000, 1n]) {
      const events = [];

      assert.throws(() => A[name](observed([1], 'source', events), observed({ length }, 'pattern', events)), TypeError);
      assert.deepEqual(events, ['source.length', 'pattern.length']);
    }

    assert.equal(A[name]([1], { 0: 1, length: 1 }), 0);
  });

  test(`${name}: source validation fails before observing the pattern`, () => {
    const error = new Error('source length');
    const source = {
      get length() {
        throw error;
      }
    };
    const pattern = {
      get length() {
        return assert.fail('Pattern accessed after source validation failed.');
      }
    };

    assert.throws(
      () => A[name](source, pattern),
      (actual) => actual === error
    );
    assert.throws(() => A[name](null, pattern), TypeError);
  });

  test(`${name}: short-circuits pairs and propagates the original accessor error`, () => {
    const error = new Error('indexed read');
    const pattern = {
      length: 2,
      0: 1,
      get 1() {
        throw error;
      }
    };

    assert.equal(A[name]([9, 9], pattern), -1);
    assert.throws(
      () => A[name]([1, 9], pattern),
      (actual) => actual === error
    );
    let patternReads = 0;
    const source = {
      length: 1,
      get 0() {
        throw error;
      }
    };
    const other = {
      length: 1,
      get 0() {
        patternReads++;

        return 1;
      }
    };

    assert.throws(
      () => A[name](source, other),
      (actual) => actual === error
    );
    assert.equal(patternReads, 0);
  });

  test(`${name}: does not cache pattern values between candidate starts`, () => {
    let reads = 0;
    const pattern = {
      length: 1,
      get 0() {
        return ++reads === 1 ? 7 : 8;
      }
    };

    assert.equal(A[name]([8, 8], pattern), name === 'indexOfSub' ? 1 : 0);
    assert.equal(reads, 2);
  });

  test(`${name}: retains the captured pattern size when a getter deletes the tail`, () => {
    const pattern = [1, 9];

    Object.defineProperty(pattern, '0', {
      get() {
        pattern.length = 1;

        return 1;
      }
    });
    // The removed second slot is read as undefined inside the original size.
    assert.equal(A[name]([1, undefined], pattern), 0);
    assert.equal(pattern.length, 1);
  });

  test(`${name}: ignores appended pattern entries and source positions`, () => {
    const source = [1];

    Object.defineProperty(source, '0', {
      get() {
        source.push(2);

        return 1;
      }
    });
    assert.equal(A[name](source, [2]), -1);
    assert.equal(source.length, 2);
    const pattern = [1];

    Object.defineProperty(pattern, '0', {
      get() {
        pattern.push(2);

        return 1;
      }
    });
    const events = [];

    assert.equal(A[name](observed([1], 'source', events), pattern), 0);
    assert.equal(pattern.length, 2);
    assert.deepEqual(events, ['source.length', 'source.0']);
  });

  test(`${name}: pattern-length side effects do not replace the source-length snapshot`, () => {
    const source = [1, 2];
    const pattern = {
      get length() {
        source.length = 0;

        return 2;
      },
      0: undefined,
      1: undefined
    };

    assert.equal(A[name](source, pattern), 0);
    assert.equal(source.length, 0);
  });

  test(`${name}: reads virtual values rather than checking presence`, () => {
    const make = () =>
      new Proxy(
        { length: 1 },
        {
          get(target, key) {
            return key === '0' ? 42 : Reflect.get(target, key);
          },
          has() {
            assert.fail('Presence checks would change virtual-value matching.');
          }
        }
      );

    assert.equal(A[name](make(), make()), 0);
  });

  test(`${name}: accepts non-iterable patterns and leaves reference values uninterpreted`, () => {
    const fn = () => assert.fail('A function element is not a predicate.');
    const pair = Proxy.revocable({}, {});

    pair.revoke();
    const pattern = Object.assign(Object.create({ 0: fn, 1: pair.proxy }), { length: 2 });

    Object.defineProperty(pattern, Symbol.iterator, {
      get() {
        return assert.fail('An array-like pattern is not iterated.');
      }
    });
    assert.equal(A[name]([fn, pair.proxy], pattern), 0);
    assert.equal(A[name]([1, 2], new Uint8Array([1, 2])), 0);
  });

  test(`${name}: aliasing does not bypass strict pair comparisons`, () => {
    const aliased = [NaN];

    assert.equal(A[name](aliased, aliased), -1);
    let lengthReads = 0;
    let valueReads = 0;
    const changing = {
      get length() {
        lengthReads++;

        return 1;
      },
      get 0() {
        return ++valueReads;
      }
    };

    assert.equal(A[name](changing, changing), -1);
    assert.equal(lengthReads, 2);
    assert.equal(valueReads, 2);
  });

  test(`${name}: preserves high candidate indexes without large allocation or traversal`, () => {
    const length = 0xffffffff;
    const start = length - 2;
    const source = Object.freeze({ [start]: 7, [start + 1]: 8, length });

    assert.equal(A[name](source, [7, 8], start), start);
    assert.equal(A[name](source, [7, 8], -2), start);
    assert.equal(A[name](source, [], Number.MAX_SAFE_INTEGER), length);
    assert.equal(A[name](source, [], -Number.MAX_SAFE_INTEGER), 0);
  });
}
