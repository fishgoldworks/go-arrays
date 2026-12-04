'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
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

function outputSlot(array, index, value) {
  assert.deepEqual(Object.getOwnPropertyDescriptor(array, index), {
    value,
    writable: true,
    enumerable: true,
    configurable: true
  });
}

test('flat tests use the selected runtime format', async () => {
  const esmMode = process.execArgv.some((arg) => arg.includes('esm-setup.mjs'));
  const root = process.env.ARRAYS_TEST_ROOT || path.resolve(__dirname, esmMode ? '../package' : '..');
  const file = path.join(root, esmMode ? 'esm/flat.mjs' : 'src/flat.js');
  const leaf = esmMode ? (await import(pathToFileURL(file).href)).default : require(file);

  assert.equal(A.flat, leaf);
});

for (const depth of [0, 1, 2, Infinity]) {
  for (const kind of ['setter', 'readonly', 'getter-only']) {
    test(`flat depth ${depth}: creates own output over inherited ${kind}`, () => {
      const value = { id: 'value' };
      const source = depth === 0 ? [value] : [[value]];
      let reads = 0;
      let writes = 0;
      const descriptor =
        kind === 'setter'
          ? {
              set() {
                writes++;
              }
            }
          : kind === 'readonly'
            ? { value: 'inherited', writable: false }
            : {
                get() {
                  reads++;

                  return 'inherited';
                }
              };
      let result;

      assert.doesNotThrow(() => {
        result = withInheritedSlot('0', descriptor, () => A.flat(source, depth));
      });
      assert.equal(result.length, 1);
      outputSlot(result, '0', value);
      assert.equal(reads, 0);
      assert.equal(writes, 0);
    });
  }

  test(`flat depth ${depth}: handles an output setter installed by a source getter`, () => {
    const previous = Object.getOwnPropertyDescriptor(Array.prototype, '0');
    let writes = 0;
    let result;
    const source = {
      length: 1,
      get 0() {
        Object.defineProperty(Array.prototype, '0', {
          configurable: true,
          set() {
            writes++;
          }
        });

        return depth === 0 ? 'value' : ['value'];
      }
    };

    try {
      result = A.flat(source, depth);
    } finally {
      if (previous) Object.defineProperty(Array.prototype, '0', previous);
      else delete Array.prototype[0];
    }

    assert.equal(result.length, 1);
    outputSlot(result, '0', 'value');
    assert.equal(writes, 0);
  });
}

for (const depth of [2, Infinity]) {
  for (const kind of ['setter', 'readonly', 'getter-only']) {
    test(`flat depth ${depth}: nested traversal frames bypass inherited ${kind}`, () => {
      let writes = 0;
      let reads = 0;
      const descriptor =
        kind === 'setter'
          ? {
              set() {
                writes++;
              }
            }
          : kind === 'readonly'
            ? { value: null, writable: false }
            : {
                get() {
                  reads++;

                  return null;
                }
              };
      // Only one output item; index 1 is used by traversal frames, not output.
      const source = [[[7]]];
      let result;

      assert.doesNotThrow(() => {
        result = withInheritedSlot('1', descriptor, () => A.flat(source, depth));
      });
      assert.deepEqual(result, [7]);
      assert.equal(writes, 0);
      assert.equal(reads, 0);
    });
  }
}

for (const depth of [1, 2, Infinity]) {
  test(`flat depth ${depth}: rejects malformed nested lengths before indexed access`, () => {
    for (const length of ['1', -1, 1.5, NaN, Infinity, -Infinity, 2 ** 32, undefined, 1n, Symbol('size')]) {
      let reads = 0;
      let visited = 0;
      const child = new Proxy([7], {
        get(_target, key) {
          if (key === 'length') {
            reads++;

            return length;
          }

          throw new Error('unexpected nested value read');
        },
        has() {
          visited++;
          throw new Error('unexpected nested position probe');
        }
      });

      assert.throws(() => A.flat([child], depth), TypeError);
      assert.equal(reads, 1);
      assert.equal(visited, 0);
    }
  });

  test(`flat depth ${depth}: checks every nested frame rather than just the first child`, () => {
    const bad = new Proxy([7], {
      get(target, key, receiver) {
        return key === 'length' ? NaN : Reflect.get(target, key, receiver);
      },
      has() {
        throw new Error('unvalidated descendant');
      }
    });

    if (depth === 1) assert.deepEqual(A.flat([[bad]], depth), [bad]);
    else assert.throws(() => A.flat([[bad]], depth), TypeError);
  });

  test(`flat depth ${depth}: validates each occurrence with one nested length read`, () => {
    let reads = 0;
    const child = new Proxy([7], {
      get(target, key, receiver) {
        if (key === 'length') {
          return ++reads === 1 ? 1 : NaN;
        }

        return Reflect.get(target, key, receiver);
      },
      has(target, key) {
        if (reads > 1) throw new Error('second occurrence not validated');

        return Reflect.has(target, key);
      }
    });

    assert.throws(() => A.flat([child, child], depth), TypeError);
    assert.equal(reads, 2);
  });

  test(`flat depth ${depth}: accepts zero and bounded nonempty nested snapshots`, () => {
    const trace = [];
    const child = new Proxy([7], {
      get(target, key, receiver) {
        trace.push(`get:${String(key)}`);

        return Reflect.get(target, key, receiver);
      },
      has(target, key) {
        trace.push(`has:${String(key)}`);

        return Reflect.has(target, key);
      }
    });

    assert.deepEqual(A.flat([[], child], depth), [7]);
    assert.deepEqual(trace, ['get:length', 'has:0', 'get:0']);
  });
}

test('flat: a value at the depth boundary is not inspected as a nested array', () => {
  const child = Proxy.revocable([], {});

  child.revoke();
  for (const [source, depth] of [
    [[child.proxy], 0],
    [[[child.proxy]], 1],
    [[[[child.proxy]]], 2]
  ]) {
    const result = A.flat(source, depth);

    assert.equal(result.length, 1);
    assert.equal(result[0], child.proxy);
  }
});

test('flat: nested length errors propagate without coercion', () => {
  for (const depth of [1, 2, Infinity]) {
    const error = { sentinel: true };
    const child = new Proxy([], {
      get() {
        throw error;
      }
    });

    assert.throws(
      () => A.flat([child], depth),
      (thrown) => thrown === error
    );
    let coerced = false;
    const coercible = new Proxy([], {
      get() {
        return {
          valueOf() {
            coerced = true;

            return 0;
          }
        };
      }
    });

    assert.throws(() => A.flat([coercible], depth), TypeError);
    assert.equal(coerced, false);
  }
});

test('flat: cross-realm arrays expand, typed arrays and ordinary array-like records remain values', () => {
  const foreign = vm.runInNewContext('[1, [2]]');
  const typed = new Uint8Array([3]);
  const record = { 0: 4, length: 1 };
  const result = A.flat([foreign, typed, record], Infinity);

  assert.deepEqual(result.slice(0, 2), [1, 2]);
  assert.equal(result[2], typed);
  assert.equal(result[3], record);
});

test('flat: array species and iterators are not consulted', () => {
  class Values extends Array {
    static get [Symbol.species]() {
      throw new Error('species');
    }
    [Symbol.iterator]() {
      throw new Error('iterator');
    }
  }
  const result = A.flat(new Values(new Values(1, 2)), Infinity);

  assert.deepEqual(result, [1, 2]);
  assert.equal(Object.getPrototypeOf(result), Array.prototype);
});

test('flat: active path entries are released after errors and repeated completed branches', () => {
  const child = [1];

  Object.defineProperty(child, 0, {
    configurable: true,
    get() {
      throw 'sentinel';
    }
  });
  assert.throws(
    () => A.flat([child], Infinity),
    (error) => error === 'sentinel'
  );
  Object.defineProperty(child, 0, { value: 1 });
  assert.deepEqual(A.flat([child, child], Infinity), [1, 1]);
});

test('flat: outputs agree with native flat on 1200 seeded acyclic cases', () => {
  let state = 8128;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return state;
  };

  const atom = { id: 1 };
  const values = [undefined, null, NaN, -0, 1, 'text', atom];

  function nested(level) {
    const result = new Array(random() % 5);

    for (let i = 0; i < result.length; i++) {
      if (random() % 4 === 0) continue;
      result[i] = level > 0 && random() % 3 === 0 ? nested(level - 1) : values[random() % values.length];
    }

    return result;
  }

  let comparisons = 0;

  for (let i = 0; i < 200; i++) {
    const source = nested(4);

    for (const depth of [0, 1, 2, 3, 4, Infinity]) {
      assert.deepEqual(A.flat(source, depth), Array.prototype.flat.call(source, depth));
      comparisons++;
    }
  }

  assert.equal(comparisons, 1200);
});
