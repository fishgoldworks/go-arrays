'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

const cases = [
  ['replace', [0], [11, 2, 3]],
  ['replaceLast', [2], [1, 2, 15]],
  ['replaceAll', [0, 1, 2], [11, 13, 15]]
];
const variants = {
  'shadowed call': (fn) => Object.assign(fn, { call: null }),
  'throwing call getter': (fn) =>
    Object.defineProperty(fn, 'call', {
      get() {
        return assert.fail('callback.call must not be read');
      }
    }),
  'redirecting call': (fn) => Object.assign(fn, { call: () => -999 }),
  'null prototype': (fn) => Object.setPrototypeOf(fn, null),
  'callable Proxy': (fn) =>
    new Proxy(fn, {
      get() {
        assert.fail('callback properties must not be read');
      },
      apply(target, receiver, args) {
        return Reflect.apply(target, receiver, args);
      }
    })
};

for (const [name, indexes, expected] of cases) {
  for (const [label, wrap] of Object.entries(variants)) {
    test(`${name}: invokes replacement with ${label}`, () => {
      const values = [1, 2, 3];
      const seen = [];
      const replacement = wrap(function (value, index, source) {
        assert.equal(this, values);
        assert.equal(source, values);
        assert.equal(arguments.length, 3);
        assert.equal(value, index + 1);
        seen.push(index);

        return value + index + 10;
      });

      assert.equal(
        A[name](values, () => true, replacement),
        values
      );
      assert.deepEqual(seen, indexes);
      assert.deepEqual(values, expected);
    });
  }

  test(`${name}: preserves a bound replacement receiver`, () => {
    const values = [1];
    const receiver = {};
    const replacement = function (value, index, source) {
      assert.equal(this, receiver);
      assert.equal(value, 1);
      assert.equal(index, 0);
      assert.equal(source, values);

      return 2;
    }.bind(receiver);

    assert.equal(A[name](values, 1, replacement), values);
    assert.deepEqual(values, [2]);
  });
  test(`${name}: skips a match deleted during predicate selection`, () => {
    const values = [1];
    let replacements = 0;

    A[name](
      values,
      () => {
        delete values[0];

        return true;
      },
      () => {
        replacements++;

        return 2;
      }
    );
    assert.equal(replacements, 0);
    assert.equal(values.length, 1);
    assert.equal(0 in values, false);
  });
  test(`${name}: rechecks deletion caused by the current-value getter`, () => {
    const values = [1];
    let reads = 0;
    let replacements = 0;

    Object.defineProperty(values, 0, {
      configurable: true,
      get() {
        if (++reads === 2) delete values[0];

        return reads;
      }
    });
    A[name](
      values,
      () => true,
      (value) => {
        replacements++;
        assert.equal(value, 2);

        return 9;
      }
    );
    assert.equal(reads, 2);
    assert.equal(replacements, 1);
    assert.equal(values.length, 1);
    assert.equal(0 in values, false);
  });
  test(`${name}: stores a thenable without inspecting or awaiting it`, () => {
    const values = [1];
    const thenable = Object.defineProperty({}, 'then', {
      get() {
        return assert.fail('replacement results are data, not awaited');
      }
    });

    A[name](values, 1, () => thenable);
    assert.equal(values[0], thenable);
  });
  test(`${name}: leaves an unselected revoked replacement callable untouched`, () => {
    const { proxy, revoke } = Proxy.revocable(() => 2, {});

    revoke();
    const values = [1];

    assert.equal(A[name](values, 99, proxy), values);
    assert.deepEqual(values, [1]);
  });
}

test('replaceAll: later callbacks observe current values without repeating matching', () => {
  const values = [1, 2, 3];
  const events = [];

  A.replaceAll(
    values,
    (value, index) => {
      events.push(['match', index, value]);

      return true;
    },
    (value, index) => {
      events.push(['replace', index, value]);
      if (index === 0) {
        values[1] = 40;
        values.push(4);
      }

      return value + 1;
    }
  );
  assert.deepEqual(events, [
    ['match', 0, 1],
    ['match', 1, 2],
    ['match', 2, 3],
    ['replace', 0, 1],
    ['replace', 1, 40],
    ['replace', 2, 3]
  ]);
  assert.deepEqual(values, [2, 41, 4, 4]);
});

test('replaceAll: a restored future match remains eligible at its original index', () => {
  const values = [1, 1];
  const seen = [];

  A.replaceAll(values, 1, (value, index) => {
    seen.push([value, index]);
    if (index === 0) {
      delete values[1];
      values[1] = 8;
    }

    return value + 1;
  });
  assert.deepEqual(seen, [
    [1, 0],
    [8, 1]
  ]);
  assert.deepEqual(values, [2, 9]);
});

test('replaceAll: originally absent matches still respect later callback deletion', () => {
  const values = [1, ,];

  A.replaceAll(
    values,
    () => true,
    (value, index) => {
      if (index === 0) values[1] = 8;
      else delete values[1];

      return 9;
    }
  );
  assert.equal(values[0], 9);
  assert.equal(values.length, 2);
  assert.equal(1 in values, false);
});

test('replaceAll: a failing destination setter preserves completed writes and stops later callbacks', () => {
  const values = [1, 2, 3];
  const seen = [];
  const failure = {};

  Object.defineProperty(values, 1, {
    configurable: true,
    get() {
      return 2;
    },
    set() {
      throw failure;
    }
  });
  assert.throws(
    () =>
      A.replaceAll(
        values,
        () => true,
        (value, index) => {
          seen.push(index);

          return value + 10;
        }
      ),
    (error) => error === failure
  );
  assert.deepEqual(seen, [0, 1]);
  assert.equal(values[0], 11);
  assert.equal(values[1], 2);
  assert.equal(values[2], 3);
});

test('replacements: literal wrappers keep callable and nested-wrapper data uninterpreted', () => {
  const fn = new Proxy(() => assert.fail('function data executed'), {
    get() {
      assert.fail('function data inspected');
    }
  });

  for (const [name] of cases) {
    const values = [1];

    A[name](values, 1, A.literal(fn));
    assert.equal(values[0], fn);
    const wrapper = A.literal(2);

    A[name](values, A.literal(fn), A.literal(wrapper));
    assert.equal(values[0], wrapper);
  }
});

test('replacement contracts select the requested module format', () => {
  const root = process.env.ARRAYS_TEST_ROOT || path.resolve(__dirname, '..');
  const selected = globalThis[Symbol.for('go-arrays.test.esm')] || require(root);

  assert.equal(A.replace, selected.replace);
  assert.equal(A.replaceLast, selected.replaceLast);
  assert.equal(A.replaceAll, selected.replaceAll);
});
