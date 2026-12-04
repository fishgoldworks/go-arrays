'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

test('reordering contracts use the selected runtime', async () => {
  const root = process.env.ARRAYS_TEST_ROOT || path.resolve(__dirname, '..', 'package');
  const esm = (await import(pathToFileURL(path.join(root, 'index.mjs')).href)).default;

  assert.equal(A.sort === esm.sort, Boolean(globalThis[Symbol.for('go-arrays.test.esm')]));
});

for (const name of ['fill', 'reverse', 'sort']) {
  test(`${name}: ignores the receiver's own method and species properties`, () => {
    const input = [3, 1, 2];

    Object.defineProperty(input, name, {
      get() {
        return assert.fail('receiver method was read');
      }
    });
    Object.defineProperty(input, 'constructor', {
      get() {
        return assert.fail('constructor was read');
      }
    });
    const result = name === 'fill' ? A.fill(input, 4, 1, 2) : A[name](input);

    assert.equal(result, input);
    assert.deepEqual([...input], name === 'fill' ? [3, 4, 2] : name === 'reverse' ? [2, 1, 3] : [1, 2, 3]);
  });
  test(`${name}: retains the documented native receiver-length reread`, () => {
    const input = [3, 1, 2];
    let reads = 0;
    const proxy = new Proxy(input, {
      get(target, key, receiver) {
        if (key === 'length') {
          return ++reads === 1 ? 3 : 2;
        }

        return Reflect.get(target, key, receiver);
      }
    });
    const result = name === 'fill' ? A.fill(proxy, 4, 1, 3) : A[name](proxy);

    assert.equal(result, proxy);
    assert.equal(reads, 2);
    assert.deepEqual(input, name === 'fill' ? [3, 4, 2] : [1, 3, 2]);
  });
}

test('fill: a callable value is stored by reference rather than invoked', () => {
  const value = () => assert.fail('fill value was called');
  const input = new Array(3);

  assert.equal(A.fill(input, value, 0, 2), input);
  assert.equal(input[0], value);
  assert.equal(input[1], value);
  assert.equal(Object.hasOwn(input, '2'), false);
});

test('fill: an ordinary destination setter remains observable', () => {
  let seen;
  const input = [0, 1];

  Object.defineProperty(input, '0', {
    get() {
      return 'original';
    },
    set(value) {
      seen = value;
    }
  });
  assert.equal(A.fill(input, 4), input);
  assert.equal(seen, 4);
  assert.equal(input[0], 'original');
  assert.equal(input[1], 4);
});

test('fill: a failing later write does not roll back earlier positions', () => {
  const input = [0, 1, 2];

  Object.defineProperty(input, '1', { writable: false });
  assert.throws(() => A.fill(input, 4), TypeError);
  assert.deepEqual(input, [4, 1, 2]);
});

test('reverse: an inherited value participates while an absent slot is not read', () => {
  const input = new Array(3);
  const prototype = Object.create(Array.prototype);

  Object.defineProperty(prototype, '2', { value: 'last', writable: true, configurable: true });
  Object.setPrototypeOf(input, prototype);
  let absentReads = 0;
  const proxy = new Proxy(input, {
    get(target, key, receiver) {
      if (key === '0') absentReads++;

      return Reflect.get(target, key, receiver);
    }
  });

  assert.equal(A.reverse(proxy), proxy);
  assert.equal(absentReads, 0);
  assert.equal(Object.hasOwn(input, '0'), true);
  assert.equal(input[0], 'last');
  assert.equal(Object.hasOwn(input, '2'), false);
  // Deletion cannot erase the inherited property itself.
  assert.equal(input[2], 'last');
  assert.equal(1 in input, false);
});

for (const variant of ['shadowed call', 'throwing call getter', 'callable proxy', 'null prototype']) {
  test(`sort: native invocation accepts a ${variant}`, () => {
    let calls = 0;
    let propertyReads = 0;
    let compare = function (left, right) {
      calls++;
      assert.equal(this, undefined);
      assert.equal(arguments.length, 2);
      assert.equal(typeof left, 'number');
      assert.equal(typeof right, 'number');

      return left - right;
    };

    if (variant === 'shadowed call') compare.call = null;
    if (variant === 'throwing call getter') {
      Object.defineProperty(compare, 'call', {
        get() {
          propertyReads++;
          throw new Error('unexpected call lookup');
        }
      });
    }

    if (variant === 'callable proxy') {
      compare = new Proxy(compare, {
        get() {
          propertyReads++;
          throw new Error('unexpected callable property lookup');
        }
      });
    }

    if (variant === 'null prototype') Object.setPrototypeOf(compare, null);
    const input = [3, , undefined, 1, 2];

    assert.equal(A.sort(input, compare), input);
    assert.deepEqual(input, [1, 2, 3, undefined, ,]);
    assert.ok(calls > 0);
    assert.equal(propertyReads, 0);
  });
}

test('sort: a bound comparator retains its bound receiver and no collection argument', () => {
  const context = { direction: -1 };
  let calls = 0;
  const compare = function (left, right) {
    calls++;
    assert.equal(this, context);
    assert.equal(arguments.length, 2);

    return this.direction * (left - right);
  }.bind(context);

  assert.deepEqual(A.sort([3, 1, 2], compare), [3, 2, 1]);
  assert.ok(calls > 0);
});

test('sort: comparator results retain native coercion and Symbol failure', () => {
  assert.deepEqual(
    A.sort([3, 1, 2], (left, right) => ({ valueOf: () => left - right })),
    [1, 2, 3]
  );
  assert.deepEqual(
    A.sort([3, 1, 2], (left, right) => String(left - right)),
    [1, 2, 3]
  );
  const input = [2, 1];

  assert.throws(() => A.sort(input, () => Symbol('not numeric')), TypeError);
  assert.deepEqual(input, [2, 1]);
});

test('sort: a falsy comparator exception propagates without swallowing its own side effects', () => {
  const input = [2, 1];
  let caught = false;

  try {
    A.sort(input, () => {
      input.push(9);
      throw false;
    });
  } catch (error) {
    caught = true;
    assert.equal(error, false);
  }

  assert.equal(caught, true);
  assert.deepEqual(input, [2, 1, 9]);
});

for (const [from, to, expected, indexes] of [
  [0, 2, ['b', 'c', 'a'], ['0', '1', '2']],
  [2, 0, ['c', 'a', 'b'], ['2', '1', '0']]
]) {
  test(`move ${from} to ${to}: captures the source then shifts adjacent live positions in order`, () => {
    const input = ['a', 'b', 'c'];
    const reads = [];
    const writes = [];
    const proxy = new Proxy(input, {
      get(target, key, receiver) {
        reads.push(key);

        return Reflect.get(target, key, receiver);
      },
      set(target, key, value, receiver) {
        writes.push([key, value]);

        return Reflect.set(target, key, value, receiver);
      }
    });

    assert.equal(A.move(proxy, from, to), proxy);
    assert.deepEqual(input, expected);
    assert.deepEqual(reads, ['length', ...indexes]);
    assert.deepEqual(
      writes.map(([key]) => key),
      [...indexes.slice(0, -1), String(to)]
    );
  });
}

test('move: a source getter changes later values before they are shifted', () => {
  const input = ['a', 'b', 'c'];
  let first = 'a';
  let reads = 0;

  Object.defineProperty(input, '0', {
    get() {
      reads++;
      input[1] = 'updated';

      return first;
    },
    set(value) {
      first = value;
    },
    configurable: true
  });
  assert.equal(A.move(input, 0, 2), input);
  assert.equal(reads, 1);
  assert.equal(first, 'updated');
  assert.equal(input[1], 'c');
  assert.equal(input[2], 'a');
});

test('move: deleting a nonconfigurable shifted position preserves earlier writes', () => {
  const input = [0, 1, , 3];

  Object.defineProperty(input, '1', { configurable: false });
  assert.throws(() => A.move(input, 0, 3), TypeError);
  assert.deepEqual(input, [1, 1, , 3]);
});

test('move: no-op does not read its selected slot or inspect constructor properties', () => {
  const input = ['a'];

  Object.defineProperty(input, '0', {
    get() {
      return assert.fail('no-op value was read');
    }
  });
  Object.defineProperty(input, 'constructor', {
    get() {
      return assert.fail('constructor was read');
    }
  });
  assert.equal(A.move(input, -1, -0), input);
});

test('move: a large valid adjacent boundary does not truncate to signed 32-bit', () => {
  const input = [];

  input.length = 0xffffffff;
  input[0xfffffffd] = 'a';
  input[0xfffffffe] = 'b';
  assert.equal(A.move(input, -2, -1), input);
  assert.equal(input[0xfffffffd], 'b');
  assert.equal(input[0xfffffffe], 'a');
  assert.equal(input.length, 0xffffffff);
  assert.deepEqual(Object.keys(input), ['4294967293', '4294967294']);
});

function choicePaths(length) {
  let paths = [[]];

  for (let size = length; size > 1; size--) {
    const next = [];

    for (const values of paths) for (let choice = 0; choice < size; choice++) next.push([...values, choice]);
    paths = next;
  }

  return paths;
}

test('shuffle: every finite draw path maps uniquely to a permutation through length five', (t) => {
  let choices;
  let length;
  let position;

  t.mock.method(Math, 'random', () => {
    assert.ok(position < choices.length, 'unexpected extra draw');
    const size = length - position;

    return (choices[position++] + 0.5) / size;
  });
  let cases = 0;
  let factorial = 1;

  for (length = 0; length <= 5; length++) {
    if (length > 0) factorial *= length;
    const permutations = new Set();
    const expected = Array.from({ length }, (_, index) => index);

    for (choices of choicePaths(length)) {
      position = 0;
      const input = expected.slice();

      assert.equal(A.shuffle(input), input);
      assert.equal(position, Math.max(0, length - 1));
      assert.deepEqual(
        [...input].sort((a, b) => a - b),
        expected
      );
      permutations.add(input.join(','));
      cases++;
    }

    assert.equal(permutations.size, factorial);
  }

  assert.equal(cases, 154);
});

test('shuffle: all five-position draw paths preserve holes, signed zero and value identity', (t) => {
  const object = {};
  let choices;
  let position;

  t.mock.method(Math, 'random', () => (choices[position] + 0.5) / (5 - position++));
  const results = new Set();

  for (choices of choicePaths(5)) {
    position = 0;
    const input = [, undefined, NaN, -0, object];

    assert.equal(A.shuffle(input), input);
    const tokens = Array.from({ length: 5 }, (_, index) => {
      if (!Object.hasOwn(input, index)) {
        return 'hole';
      }

      const value = input[index];

      if (value === undefined) {
        return 'undefined';
      }

      if (Object.is(value, -0)) {
        return '-0';
      }

      if (Number.isNaN(value)) {
        return 'NaN';
      }

      assert.equal(value, object);

      return 'object';
    });

    assert.deepEqual(tokens.slice().sort(), ['-0', 'NaN', 'hole', 'object', 'undefined']);
    results.add(tokens.join(','));
    assert.equal(position, 4);
  }

  assert.equal(results.size, 120);
});

test('shuffle: self-swaps do not read values or write frozen positions', (t) => {
  t.mock.method(Math, 'random', () => 1 - Number.EPSILON);
  const input = [1, 2, 3];
  const proxy = new Proxy(Object.freeze(input), {
    get(target, key, receiver) {
      assert.equal(key, 'length');

      return Reflect.get(target, key, receiver);
    },
    has() {
      assert.fail('unnecessary presence check');
    },
    set() {
      assert.fail('unnecessary write');
    }
  });

  assert.equal(A.shuffle(proxy), proxy);
});

test('shuffle: a later random-source failure retains completed swaps', (t) => {
  const input = [1, 2, 3];
  const failure = new Error('random source failed');
  let calls = 0;

  t.mock.method(Math, 'random', () => {
    if (++calls === 2) throw failure;

    return 0;
  });
  assert.throws(
    () => A.shuffle(input),
    (error) => error === failure
  );
  assert.equal(calls, 2);
  assert.deepEqual(input, [3, 2, 1]);
});

test('shuffle: a second swap-write failure retains the first write', (t) => {
  const input = [1, 2];

  Object.defineProperty(input, '0', { writable: false });
  t.mock.method(Math, 'random', () => 0);
  assert.throws(() => A.shuffle(input), TypeError);
  assert.deepEqual(input, [1, 1]);
});
