'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

// Change one inherited slot only for the synchronous operation; restore it before
// assertions or node:test can allocate its own arrays. Inputs own their values.
function withOutputSlot(key, descriptor, operation) {
  const previous = Object.getOwnPropertyDescriptor(Array.prototype, key);

  try {
    Object.defineProperty(Array.prototype, key, { configurable: true, ...descriptor });

    return operation();
  } finally {
    if (previous) Object.defineProperty(Array.prototype, key, previous);
    else delete Array.prototype[key];
  }
}

const traversals = ['map', 'filter', 'forEach', 'partition'];
const collectors = ['map', 'filter', 'partition'];

function expected(name, input) {
  if (name === 'partition') {
    return [input, []];
  }

  return input;
}

test('traversal tests use the selected runtime format', async () => {
  const esmMode = process.execArgv.some((arg) => arg.includes('esm-setup.mjs'));
  const root = process.env.ARRAYS_TEST_ROOT || path.resolve(__dirname, esmMode ? '../package' : '..');
  const file = path.join(root, esmMode ? 'esm/map.mjs' : 'src/map.js');
  const leaf = esmMode ? (await import(pathToFileURL(file).href)).default : require(file);

  assert.equal(A.map, leaf);
});

for (const name of collectors) {
  for (const kind of ['setter', 'getter-only', 'readonly']) {
    test(`${name}: result slots bypass inherited ${kind}`, () => {
      const first = { id: 1 };
      const source = { 0: first, 1: undefined, length: 2 };
      let writes = 0;
      const descriptor =
        kind === 'readonly'
          ? { value: 'inherited', writable: false }
          : {
              get() {
                return 'inherited';
              },
              ...(kind === 'setter'
                ? {
                    set() {
                      writes++;
                    }
                  }
                : {})
            };
      const result = withOutputSlot('0', descriptor, () => A[name](source, (value) => (name === 'map' ? value : true)));

      assert.deepEqual(result, expected(name, [first, undefined]));
      assert.equal(writes, 0);
      const output = name === 'partition' ? result[0] : result;

      assert.equal(Object.getPrototypeOf(output), Array.prototype);
      assert.deepEqual(Object.getOwnPropertyDescriptor(output, '0'), {
        value: first,
        writable: true,
        enumerable: true,
        configurable: true
      });
      assert.equal(output[0], first);
    });
  }

  test(`${name}: callback-installed output setter does not intercept a value`, () => {
    let writes = 0;
    const result = withOutputSlot('1', { value: 'initial', writable: true }, () =>
      A[name]([2, 3], (value, index) => {
        if (index === 1)
          Object.defineProperty(Array.prototype, '1', {
            configurable: true,
            set() {
              writes++;
            }
          });

        return name === 'map' ? value : true;
      })
    );

    assert.deepEqual(result, expected(name, [2, 3]));
    assert.equal(writes, 0);
  });
}

test('partition: both output groups own their positions', () => {
  let writes = 0;
  const result = withOutputSlot(
    '0',
    {
      set() {
        writes++;
      }
    },
    () => A.partition([0, 1, 2, 3], (value) => value % 2)
  );

  assert.deepEqual(result, [
    [1, 3],
    [0, 2]
  ]);
  assert.equal(writes, 0);
  assert.notEqual(result[0], result[1]);
  assert.ok(Object.hasOwn(result[0], '0'));
  assert.ok(Object.hasOwn(result[1], '0'));
});

for (const name of traversals) {
  test(`${name}: invokes a callback with a shadowed call property`, () => {
    const source = [2, 4];
    const seen = [];
    const callback = Object.assign(
      function (value, index, array) {
        seen.push([this === source, array === source, value, index]);

        return name === 'map' ? value : true;
      },
      { call: null }
    );
    let result;

    assert.doesNotThrow(() => {
      result = A[name](source, callback);
    });
    assert.deepEqual(seen, [
      [true, true, 2, 0],
      [true, true, 4, 1]
    ]);
    if (name === 'forEach') assert.equal(result, source);
    else assert.deepEqual(result, expected(name, source));
  });
  test(`${name}: callable proxies receive apply without property reads`, () => {
    const source = [2, 4];
    const seen = [];
    const fn = new Proxy(
      function (value) {
        return value;
      },
      {
        get() {
          assert.fail('callback properties must not be read');
        },
        apply(target, receiver, args) {
          seen.push([receiver === source, args[0], args[1], args[2] === source]);

          return Reflect.apply(target, receiver, args);
        }
      }
    );
    const result = A[name](source, fn);

    assert.deepEqual(seen, [
      [true, 2, 0, true],
      [true, 4, 1, true]
    ]);
    if (name === 'forEach') assert.equal(result, source);
    else assert.deepEqual(result, expected(name, source));
  });
  test(`${name}: null-prototype callbacks retain invocation and return contracts`, () => {
    const fn = Object.setPrototypeOf(function (value) {
      return value;
    }, null);
    let result;

    assert.doesNotThrow(() => {
      result = A[name]([2], fn);
    });
    assert.deepEqual(result, expected(name, [2]));
  });
  test(`${name}: ignores thenables instead of awaiting or assimilating them`, () => {
    const marker = Object.defineProperty({}, 'then', {
      get() {
        return assert.fail('unexpected then read');
      }
    });
    const seen = [];
    const source = [0, 1];
    const result = A[name](source, (value) => {
      seen.push(value);

      return marker;
    });

    assert.deepEqual(seen, source);
    if (name === 'map') assert.deepEqual(result, [marker, marker]);
    else if (name === 'forEach') assert.equal(result, source);
    else assert.deepEqual(result, expected(name, source));
  });
  test(`${name}: propagates falsy callback throws and stops traversal`, () => {
    for (const failure of [undefined, null, false, 0, '']) {
      const seen = [];
      let caught = false;

      try {
        A[name]([1, 2, 3], (value) => {
          seen.push(value);
          throw failure;
        });
      } catch (error) {
        caught = true;
        assert.equal(error, failure);
      }

      assert.equal(caught, true);
      assert.deepEqual(seen, [1]);
    }
  });
}

for (const name of traversals) {
  test(`${name}: preserves bound-function receiver semantics`, () => {
    const receiver = { label: 'bound' };
    const source = [2];
    let actual;
    const fn = function (value, index, array) {
      actual = [this, value, index, array];

      return value;
    }.bind(receiver);
    const result = A[name](source, fn);

    assert.deepEqual(actual, [receiver, 2, 0, source]);
    assert.deepEqual(result, expected(name, source));
  });
}

test('traversal: sparse output and callback mutation agree with independent references', () => {
  const HOLE = Symbol('hole');
  const alphabet = [HOLE, undefined, 0, 1];
  const sparseInputs = [[]];

  for (let length = 1; length <= 3; length++) {
    for (let code = 0; code < 4 ** length; code++) {
      const input = new Array(length);
      let remaining = code;

      for (let i = 0; i < length; i++) {
        const value = alphabet[remaining % 4];

        if (value !== HOLE) input[i] = value;
        remaining = Math.floor(remaining / 4);
      }

      sparseInputs.push(input);
    }
  }

  function execute(input, name, action, candidate) {
    const source = input.slice();
    const seen = [];
    const fn = (value, index) => {
      seen.push([value, index]);
      if (index === 0 && action === 'fill-delete-append') {
        source[1] = 8;
        delete source[2];
        source.push(9);
      }

      if (index === 0 && action === 'shrink') source.length = 0;

      return name === 'map' ? { value, index } : value;
    };

    let result;

    if (candidate) result = A[name](source, fn);
    else if (name === 'partition') {
      const groups = [[], []];

      source.forEach((value, index) => groups[fn(value, index) ? 0 : 1].push(value));
      result = groups;
    } else {
      result = Array.prototype[name].call(source, fn);
      if (name === 'forEach') result = source;
    }

    return { result, seen, source };
  }

  let comparisons = 0;

  for (const input of sparseInputs) {
    for (const name of traversals) {
      for (const action of ['none', 'fill-delete-append', 'shrink']) {
        assert.deepEqual(execute(input, name, action, true), execute(input, name, action, false));
        comparisons++;
      }
    }
  }

  assert.equal(comparisons, 1020);
});

test('iterator: valid small ranges agree with a positional reference', () => {
  let combinations = 0;

  for (let size = 0; size <= 5; size++) {
    for (let start = -1; start <= size; start++) {
      for (let end = -1; end <= size; end++) {
        for (const step of [-3, -2, -1, 1, 2, 3]) {
          const valid =
            start === end || (start < end && start >= 0 && step > 0) || (start > end && start < size && step < 0);

          if (!valid) continue;
          const source = Array.from({ length: size }, (_, i) => ({ index: i }));
          const expectedValues = [];

          for (let index = start; index >= 0 && index < size && (step > 0 ? index < end : index > end); index += step) {
            expectedValues.push(source[index]);
          }

          const iterator = A.iterator(source, start, end, step);

          assert.equal(iterator[Symbol.iterator](), iterator);
          for (const value of expectedValues) {
            assert.equal(iterator.hasNext(), true);
            assert.equal(iterator.hasNext(), true);
            assert.deepEqual(iterator.next(), { value, done: false });
          }

          assert.equal(iterator.hasNext(), false);
          source.push('must not revive');
          assert.deepEqual(iterator.next(), { value: undefined, done: true });
          assert.deepEqual(iterator.next(), { value: undefined, done: true });
          combinations++;
        }
      }
    }
  }

  assert.equal(combinations, 372);
});

test('iterator: hasNext and iterator identity never read source values', () => {
  const accesses = [];
  const source = new Proxy(
    { length: 1, 0: 4 },
    {
      get(target, key) {
        accesses.push(key);

        return Reflect.get(target, key);
      }
    }
  );
  const iterator = A.iterator(source);

  assert.deepEqual(accesses, ['length']);
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator[Symbol.iterator](), iterator);
  assert.equal(iterator.hasNext(), true);
  assert.deepEqual(accesses, ['length']);
  assert.deepEqual(iterator.next(), { value: 4, done: false });
  assert.deepEqual(accesses, ['length', '0']);
  assert.equal(iterator.hasNext(), false);
  assert.deepEqual(iterator.next(), { value: undefined, done: true });
  assert.deepEqual(accesses, ['length', '0']);
});

test('iterator: falsy getter failures remain retryable in both directions', () => {
  for (const reverse of [false, true])
    for (const failure of [undefined, false, null, 0, '']) {
      let attempts = 0;
      const source = {
        length: 1,
        get 0() {
          if (attempts++ === 0) throw failure;

          return 7;
        }
      };
      const iterator = A.iterator(source, 0, reverse ? -1 : 1);
      let thrown = false;

      try {
        iterator.next();
      } catch (error) {
        thrown = true;
        assert.equal(error, failure);
      }

      assert.equal(thrown, true);
      assert.equal(iterator.hasNext(), true);
      assert.deepEqual(iterator.next(), { value: 7, done: false });
      assert.deepEqual(iterator.next(), { value: undefined, done: true });
      assert.equal(attempts, 2);
    }
});

test('iterator: early for-of exit leaves a pure positional iterator resumable', () => {
  const source = [1, 2, 3];
  const iterator = A.iterator(source);

  for (const value of iterator) {
    assert.equal(value, 1);
    break;
  }

  source[1] = 9;
  assert.deepEqual([...iterator], [9, 3]);
  assert.deepEqual([...iterator], []);
});

test('iterator: distinct instances keep independent cursor and completion state', () => {
  const source = [1, 2];
  const first = A.iterator(source);
  const second = A.iterator(source);

  assert.deepEqual([...first], [1, 2]);
  source[0] = 9;
  assert.deepEqual(second.next(), { value: 9, done: false });
  assert.equal(first.hasNext(), false);
  assert.equal(second.hasNext(), true);
});
