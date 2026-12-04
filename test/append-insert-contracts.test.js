'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

// Install only for the synchronous action and restore before assertions/reporting.
function withSlot(index, descriptor, action) {
  const previous = Object.getOwnPropertyDescriptor(Array.prototype, index);

  Object.defineProperty(Array.prototype, index, { ...descriptor, configurable: true });
  try {
    return action();
  } finally {
    if (previous) Object.defineProperty(Array.prototype, index, previous);
    else delete Array.prototype[index];
  }
}

test('tests exercise the selected runtime', async () => {
  const root = process.env.ARRAYS_TEST_ROOT || path.resolve(__dirname, '..', 'package');
  const esm = (await import(pathToFileURL(path.join(root, 'index.mjs')).href)).default;

  assert.equal(A.insertAll === esm.insertAll, Boolean(globalThis[Symbol.for('go-arrays.test.esm')]));
});

for (const kind of ['setter', 'readonly', 'getter-only']) {
  for (const index of [0, 1]) {
    test(`insertAll: snapshot slot ${index} bypasses inherited ${kind}`, () => {
      const values = [{ id: 1 }, { id: 2 }];
      const array = ['left', 'right'];
      let intercepts = 0;
      const descriptor =
        kind === 'setter'
          ? {
              set() {
                intercepts++;
              }
            }
          : kind === 'readonly'
            ? { value: 'inherited', writable: false }
            : {
                get() {
                  intercepts++;

                  return 'inherited';
                }
              };
      let returned;
      let error;

      try {
        returned = withSlot(index, descriptor, () => A.insertAll(array, 0, values));
      } catch (caught) {
        error = caught;
      }

      assert.equal(error, undefined);
      assert.equal(intercepts, 0);
      assert.equal(returned, array);
      assert.deepEqual(array, [values[0], values[1], 'left', 'right']);
      assert.equal(array[0], values[0]);
      assert.equal(array[1], values[1]);
    });
  }
}

for (const kind of ['setter', 'readonly', 'getter-only']) {
  test(`insertAll: snapshot protects a ${kind} installed by its source getter`, () => {
    const array = ['left'];
    const value = { id: 7 };
    let reads = 0;
    let intercepts = 0;
    const values = [null];
    const descriptor =
      kind === 'setter'
        ? {
            set() {
              intercepts++;
            }
          }
        : kind === 'readonly'
          ? { value: 'inherited', writable: false }
          : {
              get() {
                intercepts++;

                return 'inherited';
              }
            };

    Object.defineProperty(values, 0, {
      get() {
        reads++;
        Object.defineProperty(Array.prototype, 0, { ...descriptor, configurable: true });

        return value;
      }
    });
    const previous = Object.getOwnPropertyDescriptor(Array.prototype, 0);
    let returned;
    let error;

    try {
      returned = A.insertAll(array, 0, values);
    } catch (caught) {
      error = caught;
    } finally {
      if (previous) Object.defineProperty(Array.prototype, 0, previous);
      else delete Array.prototype[0];
    }

    assert.equal(error, undefined);
    assert.equal(reads, 1);
    assert.equal(intercepts, 0);
    assert.equal(returned, array);
    assert.deepEqual(array, [value, 'left']);
  });
}

test('insertAll: captures undefined as an own value before prototypes change again', () => {
  const array = ['left', 'right'];
  const values = [undefined, 2];
  let calls = 0;

  Object.defineProperty(values, 1, {
    get() {
      Object.defineProperty(Array.prototype, 0, { value: 99, configurable: true, writable: true });

      return 2;
    }
  });
  let error;

  try {
    withSlot(
      0,
      {
        set() {
          calls++;
        }
      },
      () => A.insertAll(array, 0, values)
    );
  } catch (caught) {
    error = caught;
  }

  assert.equal(error, undefined);
  assert.equal(calls, 0);
  assert.deepEqual(array, [undefined, 2, 'left', 'right']);
  assert.equal(Object.hasOwn(array, 0), true);
});

test('insertAll: inherited input accessors are read once, not replayed from the snapshot', () => {
  const array = ['left'];
  const values = new Array(1);
  const value = { id: 7 };
  let reads = 0;
  let error;

  try {
    withSlot(
      0,
      {
        get() {
          reads++;

          return value;
        }
      },
      () => A.insertAll(array, 0, values)
    );
  } catch (caught) {
    error = caught;
  }

  assert.equal(error, undefined);
  assert.equal(reads, 1);
  assert.equal(array[0], value);
  assert.deepEqual(array, [value, 'left']);
  assert.equal(Object.hasOwn(values, 0), false);
});

test('insertAll: a source capture error still precedes every library destination write', () => {
  const array = ['left', 'right'];
  const values = [1, 2];
  const error = new Error('source');
  let intercepted = 0;
  let writes = 0;

  Object.defineProperty(values, 1, {
    get() {
      throw error;
    }
  });
  const destination = new Proxy(array, {
    set(target, key, value, receiver) {
      writes++;

      return Reflect.set(target, key, value, receiver);
    },
    deleteProperty(target, key) {
      writes++;

      return Reflect.deleteProperty(target, key);
    }
  });
  let actual;

  try {
    withSlot(
      0,
      {
        set() {
          intercepted++;
        }
      },
      () => A.insertAll(destination, 0, values)
    );
  } catch (caught) {
    actual = caught;
  }

  assert.equal(actual, error);
  assert.equal(writes, 0);
  assert.equal(intercepted, 0);
  assert.deepEqual(array, ['left', 'right']);
});

for (const name of ['append', 'appendAll', 'insert', 'insertAll']) {
  test(`${name}: preserves ordinary destination setter behavior`, () => {
    const array = [];
    const value = { id: 1 };
    let calls = 0;
    let received;
    let returned;

    withSlot(
      0,
      {
        set(item) {
          calls++;
          received = item;
        }
      },
      () => {
        if (name === 'append') returned = A.append(array, value);
        else if (name === 'appendAll') returned = A.appendAll(array, [value]);
        else if (name === 'insert') returned = A.insert(array, 0, value);
        else returned = A.insertAll(array, 0, [value]);
      }
    );
    assert.equal(calls, 1);
    assert.equal(received, value);
    assert.equal(returned, array);
    assert.equal(Object.hasOwn(array, 0), false);
    assert.equal(array.length, name.startsWith('append') ? 0 : 1);
  });
}

test('appendAll: reads source values between destination writes', () => {
  const array = ['left'];
  const values = [1, 2];
  const events = [];
  const source = new Proxy(values, {
    get(target, key, receiver) {
      events.push(`source:${String(key)}`);

      return Reflect.get(target, key, receiver);
    }
  });
  const destination = new Proxy(array, {
    get(target, key, receiver) {
      events.push(`target:${String(key)}`);

      return Reflect.get(target, key, receiver);
    },
    set(target, key, value, receiver) {
      events.push(`write:${String(key)}`);
      if (key === '1') values[1] = 3;

      return Reflect.set(target, key, value, receiver);
    }
  });

  assert.equal(A.appendAll(destination, source), destination);
  assert.deepEqual(array, ['left', 1, 3]);
  assert.deepEqual(events, ['target:length', 'source:length', 'source:0', 'write:1', 'source:1', 'write:2']);
});

test('appendAll: source failure preserves earlier writes without rollback', () => {
  const array = [0];
  const values = [1, 2];

  Object.defineProperty(values, 1, {
    get() {
      throw null;
    }
  });
  let caught = false;

  try {
    A.appendAll(array, values);
  } catch (error) {
    caught = true;
    assert.equal(error, null);
  }

  assert.equal(caught, true);
  assert.deepEqual(array, [0, 1]);
});

for (const name of ['appendAll', 'insertAll']) {
  test(`${name}: array subclasses do not invoke source collection protocols`, () => {
    class Values extends Array {
      static get [Symbol.species]() {
        throw new Error('species');
      }
    }
    const source = new Values(1, 2);

    for (const key of ['constructor', 'slice', Symbol.iterator, Symbol.isConcatSpreadable]) {
      Object.defineProperty(source, key, {
        get() {
          throw new Error('protocol');
        }
      });
    }

    const destination = [0];
    const returned = name === 'appendAll' ? A.appendAll(destination, source) : A.insertAll(destination, 1, source);

    assert.equal(returned, destination);
    assert.deepEqual(destination, [0, 1, 2]);
  });
}
