'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

function withInheritedSlot(index, descriptor, operation) {
  const previous = Object.getOwnPropertyDescriptor(Array.prototype, index);

  try {
    Object.defineProperty(Array.prototype, index, { configurable: true, ...descriptor });

    return operation();
  } finally {
    if (previous) Object.defineProperty(Array.prototype, index, previous);
    else delete Array.prototype[index];
  }
}

function ownValue(array, index, value) {
  assert.deepEqual(Object.getOwnPropertyDescriptor(array, index), {
    value,
    writable: true,
    enumerable: true,
    configurable: true
  });
}

function inheritedDescriptor(kind, observed) {
  if (kind === 'setter') {
    return {
      set() {
        observed.writes++;
      }
    };
  }

  if (kind === 'readonly') {
    return { value: 'inherited', writable: false };
  }

  return {
    get() {
      observed.reads++;

      return 'inherited';
    }
  };
}

test('multiset contracts use the selected runtime format', async () => {
  const esmMode = process.execArgv.some((arg) => arg.includes('esm-setup.mjs'));
  const root = process.env.ARRAYS_TEST_ROOT || path.resolve(__dirname, esmMode ? '../package' : '..');

  for (const name of ['union', 'intersect', 'diff']) {
    const file = path.join(root, esmMode ? `esm/${name}.mjs` : `src/${name}.js`);
    const leaf = esmMode ? (await import(pathToFileURL(file).href)).default : require(file);

    assert.equal(A[name], leaf);
  }
});

for (const name of ['union', 'intersect', 'diff']) {
  for (const kind of ['setter', 'readonly', 'getter-only']) {
    test(`${name}: single-input output bypasses inherited ${kind}`, () => {
      const value = { id: 'first' };
      const source = [value];
      const observed = { reads: 0, writes: 0 };
      let result;

      assert.doesNotThrow(() => {
        result = withInheritedSlot('0', inheritedDescriptor(kind, observed), () => A[name](source));
      });
      assert.equal(result.length, 1);
      assert.notEqual(result, source);
      ownValue(result, '0', value);
      assert.deepEqual(observed, { reads: 0, writes: 0 });
      assert.deepEqual(source, [value]);
    });
  }

  test(`${name}: output checks inherited slots after the source getter`, () => {
    const value = { id: 'captured' };
    const previous = Object.getOwnPropertyDescriptor(Array.prototype, '0');
    let writes = 0;
    let reads = 0;
    let result;
    const source = {
      length: 1,
      get 0() {
        reads++;
        Object.defineProperty(Array.prototype, '0', {
          configurable: true,
          set() {
            writes++;
          }
        });

        return value;
      }
    };

    try {
      result = A[name](source);
    } finally {
      if (previous) Object.defineProperty(Array.prototype, '0', previous);
      else delete Array.prototype[0];
    }

    ownValue(result, '0', value);
    assert.equal(reads, 1);
    assert.equal(writes, 0);
  });

  test(`${name}: validates all lengths before values and reads each argument occurrence once`, () => {
    const trace = [];

    function source(label) {
      return new Proxy(
        { 0: 'x', length: 1 },
        {
          get(target, key, receiver) {
            trace.push(`${label}:${String(key)}`);

            return Reflect.get(target, key, receiver);
          },
          has() {
            assert.fail('multisets read every indexed position directly');
          }
        }
      );
    }

    const first = source('first');
    const second = source('second');
    const third = source('third');

    assert.deepEqual(A[name](first, second, third), name === 'diff' ? [] : ['x']);
    assert.deepEqual(trace, [
      'first:length',
      'second:length',
      'third:length',
      ...(name === 'diff' ? ['second:0', 'third:0', 'first:0'] : ['first:0', 'second:0', 'third:0'])
    ]);
  });

  test(`${name}: output is dense while input holes and references are preserved`, () => {
    const value = {};
    const source = [value, , undefined, -0, NaN];
    const result = A[name](source);

    assert.deepEqual(result, [value, undefined, undefined, -0, NaN]);
    for (let i = 0; i < result.length; i++) ownValue(result, i, result[i]);
    assert.equal(1 in source, false);
    assert.equal(result[0], value);
    assert.equal(Object.is(result[3], -0), true);
    result[0] = 'independent result';
    assert.equal(source[0], value);
  });

  test(`${name}: sources need no iterator, species, slice or presence protocol`, () => {
    const source = new Proxy(
      { length: 2 },
      {
        get(_target, key) {
          if (key === 'length') {
            return 2;
          }

          if (key === '0') {
            return 'virtual';
          }

          if (key === '1') {
            return undefined;
          }

          assert.fail(`unexpected property ${String(key)}`);
        },
        has() {
          assert.fail('presence must not replace indexed reads');
        }
      }
    );

    assert.deepEqual(A[name](source), ['virtual', undefined]);
  });

  test(`${name}: keeps opaque values uninterpreted across multiple inputs`, () => {
    const revoked = Proxy.revocable({}, {});

    revoked.revoke();
    const fn = () => assert.fail('function elements are not predicates');
    const symbol = Symbol('key');
    const sameDescription = Symbol('key');
    const first = [revoked.proxy, fn, symbol, 1n, 1, -0, NaN];
    const second = [revoked.proxy, fn, sameDescription, 1n, 0, NaN];
    const result = A[name](first, second);
    const expected =
      name === 'union'
        ? [...first, sameDescription, NaN]
        : name === 'intersect'
          ? [revoked.proxy, fn, 1n, -0]
          : [symbol, 1, NaN];

    assert.equal(result.length, expected.length);
    for (let i = 0; i < expected.length; i++) assert.equal(Object.is(result[i], expected[i]), true);
  });
}

for (const kind of ['setter', 'readonly', 'getter-only']) {
  for (const value of ['extra', NaN]) {
    test(`union: extra ${String(value)} output bypasses inherited ${kind}`, () => {
      const observed = { reads: 0, writes: 0 };
      let result;

      assert.doesNotThrow(() => {
        result = withInheritedSlot('1', inheritedDescriptor(kind, observed), () => A.union(['first'], [value]));
      });
      assert.deepEqual(result, ['first', value]);
      ownValue(result, '1', value);
      assert.deepEqual(observed, { reads: 0, writes: 0 });
    });
  }

  test(`intersect: final output bypasses a late inherited ${kind}`, () => {
    const value = {};
    const previous = Object.getOwnPropertyDescriptor(Array.prototype, '0');
    const observed = { reads: 0, writes: 0 };
    let result;
    const later = {
      length: 1,
      get 0() {
        Object.defineProperty(Array.prototype, '0', { configurable: true, ...inheritedDescriptor(kind, observed) });

        return value;
      }
    };

    try {
      result = A.intersect([value], later);
    } finally {
      if (previous) Object.defineProperty(Array.prototype, '0', previous);
      else delete Array.prototype[0];
    }

    assert.equal(result.length, 1);
    ownValue(result, '0', value);
    assert.deepEqual(observed, { reads: 0, writes: 0 });
  });
}

test('union: later input capture bypasses an inherited slot without losing its needed count', () => {
  const value = {};
  let writes = 0;
  const result = withInheritedSlot(
    '0',
    {
      set() {
        writes++;
      }
    },
    () => A.union([], [value])
  );

  assert.deepEqual(result, [value]);
  ownValue(result, '0', value);
  assert.equal(writes, 0);
});

for (const name of ['union', 'intersect', 'diff']) {
  test(`${name}: captured lengths stay fixed while later indexed values remain live`, () => {
    const second = [1, 2];
    const first = {
      length: 1,
      get 0() {
        second[0] = 3;
        second.push(4);

        return 3;
      }
    };
    const result = A[name](first, second);

    assert.deepEqual(result, name === 'union' ? [3, 2] : [3]);
    assert.deepEqual(second, [3, 2, 4]);
  });

  test(`${name}: later failures are observed even after an empty first input`, () => {
    const error = { marker: name };
    const later = {
      length: 1,
      get 0() {
        throw error;
      }
    };

    assert.throws(
      () => A[name]([], later),
      (caught) => caught === error
    );
  });
}

test('multiset output helper: permits the final legal index and rejects overflow without traversal', async () => {
  const esmMode = process.execArgv.some((arg) => arg.includes('esm-setup.mjs'));
  const root = process.env.ARRAYS_TEST_ROOT || path.resolve(__dirname, esmMode ? '../package' : '..');
  const file = path.join(root, esmMode ? 'esm/internal/multiset.mjs' : 'src/internal/multiset.js');
  const helper = esmMode ? await import(pathToFileURL(file).href) : require(file);
  const result = new Array(0xfffffffe);

  helper.appendValue(result, 'last');
  assert.equal(result.length, 0xffffffff);
  ownValue(result, '4294967294', 'last');
  assert.throws(() => helper.appendValue(result, 'overflow'), RangeError);
  assert.equal(result.length, 0xffffffff);
  assert.equal(Object.hasOwn(result, '4294967295'), false);
});
