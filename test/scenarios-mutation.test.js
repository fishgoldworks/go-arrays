'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

for (const [name, call] of [
  ['append', (a) => A.append(a, 1, 2)],
  ['appendAll', (a) => A.appendAll(a, [1, 2])],
  ['insert', (a) => A.insert(a, 0, 1, 2)],
  ['insertAll', (a) => A.insertAll(a, 0, [1, 2])]
]) {
  test(`capacity: ${name} rejects overflow by more than one before any write`, () => {
    const a = [];

    a.length = 0xfffffffe;
    let writes = 0;
    const proxy = new Proxy(a, {
      set() {
        writes++;

        return true;
      },
      deleteProperty() {
        writes++;

        return true;
      }
    });

    assert.throws(() => call(proxy), RangeError);
    assert.equal(writes, 0);
    assert.equal(a.length, 0xfffffffe);
    assert.deepEqual(Object.keys(a), []);
  });
  test(`capacity: ${name} propagates a rejecting proxy write without fallback`, () => {
    const error = new Error('write');

    assert.throws(
      () =>
        call(
          new Proxy([], {
            set() {
              throw error;
            }
          })
        ),
      (x) => x === error
    );
    assert.throws(
      () =>
        call(
          new Proxy([], {
            set() {
              return false;
            }
          })
        ),
      TypeError
    );
  });
}

for (const [name, call] of [
  ['append', (a) => A.append(a)],
  ['appendAll', (a) => A.appendAll(a, [])],
  ['insert', (a) => A.insert(a, 0)],
  ['insertAll', (a) => A.insertAll(a, 0, [])],
  ['removeAt', (a) => A.removeAt(a, [-100, 100])],
  ['replaceAll', (a) => A.replaceAll(a, 'absent', 0)]
])
  test(`no-op mutation: ${name} requires neither indexed reads nor writes`, () => {
    const input = [1, 2];
    const p = new Proxy(input, {
      get(target, key, receiver) {
        // Searching is allowed to read its values; no-op insertion must not.
        if (name !== 'replaceAll' && /^(0|1)$/.test(String(key))) assert.fail('no-op read an element');

        return Reflect.get(target, key, receiver);
      },
      set() {
        return assert.fail('no-op wrote a property');
      },
      deleteProperty() {
        return assert.fail('no-op deleted a property');
      }
    });

    assert.equal(call(p), p);
  });
for (const [name, invoke, expected] of [
  ['appendAll', (a) => A.appendAll(a, a), [, 2, undefined, 2]],
  ['insertAll', (a) => A.insertAll(a, 1, a), [, undefined, 2, 2]]
])
  test(`aliasing: ${name} preserves original holes but materializes inserted values`, () => {
    const input = [, 2];

    assert.equal(invoke(input), input);
    assert.deepEqual(input, expected);
  });
for (const name of ['appendAll', 'insertAll']) {
  test(`bulk values: ${name} keeps non-array iterables and functions as literal elements`, () => {
    const typed = new Uint8Array([1, 2]),
      set = new Set([1]),
      fn = () => assert.fail('function invoked');

    for (const value of [typed, set, fn, null, undefined, 'ab', { 0: 1, length: 1 }]) {
      const a = [];

      name === 'appendAll' ? A.appendAll(a, value) : A.insertAll(a, 0, value);
      assert.equal(a.length, 1);
      assert.equal(a[0], value);
    }
  });
}

for (const [name, invoke] of [
  ['remove', (a) => A.remove(a, 2)],
  ['removeLast', (a) => A.removeLast(a, 2)],
  ['removeRange', (a) => A.removeRange(a, 0, 1)],
  ['retainRange', (a) => A.retainRange(a, 1)],
  ['fill', (a) => A.fill(a, 9)],
  ['reverse', (a) => A.reverse(a)],
  ['sort', (a) => A.sort(a)]
])
  test(`intrinsic methods: ${name} ignores shadowed native methods on the target`, () => {
    const a = [2, 1, 3];

    for (const key of ['splice', 'copyWithin', 'fill', 'reverse', 'sort']) {
      Object.defineProperty(a, key, {
        value() {
          return assert.fail(`shadowed ${key} invoked`);
        }
      });
    }

    const b = [2, 1, 3];

    invoke(b);
    assert.equal(invoke(a), a);
    assert.deepEqual(a, b);
  });
for (const [name, invoke] of [
  ['remove', (a) => A.remove(a, 2)],
  ['removeLast', (a) => A.removeLast(a, 2)],
  ['removeAll', (a) => A.removeAll(a, 2)],
  ['removeAt', (a) => A.removeAt(a, 1)],
  ['removeRange', (a) => A.removeRange(a, 1, 2)],
  ['retainRange', (a) => A.retainRange(a, 0, 1)],
  ['retainAll', (a) => A.retainAll(a, 1)]
])
  test(`restricted arrays: ${name} reports nonconfigurable trailing properties`, () => {
    const a = [1, 2];

    Object.defineProperty(a, '1', { configurable: false });
    assert.throws(() => invoke(a), TypeError);
    assert.equal(Object.getOwnPropertyDescriptor(a, '1').configurable, false);
  });
for (const [name, invoke] of [
  ['fill', (a) => A.fill(a, 9, 0, 1)],
  ['replace', (a) => A.replace(a, 1, 9)],
  ['replaceLast', (a) => A.replaceLast(a, 1, 9)],
  ['replaceAll', (a) => A.replaceAll(a, 1, 9)],
  ['reverse', (a) => A.reverse(a)],
  ['sort', (a) => A.sort(a)],
  ['move', (a) => A.move(a, 0, 1)]
])
  test(`restricted arrays: ${name} succeeds on writable sealed positions`, () => {
    const a = Object.seal([1, 2]);

    assert.equal(invoke(a), a);
    assert.equal(a.length, 2);
  });
test('removal positions: aliases of positive and negative indexes are deduplicated', () => {
  const a = [0, 1, 2, 3],
    indices = Object.freeze([0, -4, 3, -1, 1, -3]);

  assert.deepEqual(A.removeAt(a, indices), [2]);
});
test('removal positions: invalid later index prevents earlier library deletion', () => {
  for (const invalid of [null, '1', 1n, undefined, NaN, Infinity, 0.5]) {
    const a = [0, 1, 2];

    assert.throws(() => A.removeAt(a, [0, invalid]));
    assert.deepEqual(a, [0, 1, 2]);
  }
});
for (const name of ['remove', 'removeLast']) {
  test(`single removal: ${name} ignores a match removed by its own predicate`, () => {
    const a = [1];

    assert.equal(
      A[name](a, () => {
        a.length = 0;

        return true;
      }),
      a
    );
    assert.deepEqual(a, []);
  });
}

test('frozen no-op move still validates the requested positions', () => {
  const a = Object.freeze([1]);

  assert.equal(A.move(a, -1, 0), a);
  assert.throws(() => A.move(a, 1, 1), RangeError);
  assert.throws(() => A.move(a, NaN, NaN), RangeError);
});
test('move propagates a failing deletion when a hole must move onto a nonconfigurable slot', () => {
  const a = [, 1];

  Object.defineProperty(a, '1', { configurable: false });
  assert.throws(() => A.move(a, 0, 1), TypeError);
});
test('native sorting remains lexicographic by default and stable for comparator ties', () => {
  assert.deepEqual(A.sort([10, 2, 1]), [1, 10, 2]);
  const a = [{ id: 3 }, { id: 1 }, { id: 2 }];
  const first = a[0];

  A.sort(a, () => 0);
  assert.equal(a[0], first);
  assert.deepEqual(
    a.map((x) => x.id),
    [3, 1, 2]
  );
});
test('native sort orders defined values, explicit undefined, then holes', () => {
  const a = [, 3, undefined, 1, ,];

  assert.deepEqual(
    A.sort(a, (x, y) => x - y),
    [1, 3, undefined, , ,]
  );
});
test('shuffle has no random calls for fewer than two positions', (t) => {
  t.mock.method(Math, 'random', () => assert.fail('unnecessary random draw'));
  assert.deepEqual(A.shuffle([]), []);
  assert.deepEqual(A.shuffle([1]), [1]);
});
test('shuffle visits each shrinking boundary once and permits both endpoint choices', (t) => {
  const draws = [0.999999, 0, 0.999999];
  let count = 0;

  t.mock.method(Math, 'random', () => {
    assert.ok(count < draws.length);

    return draws[count++];
  });
  assert.deepEqual(A.shuffle([0, 1, 2, 3]), [2, 1, 0, 3]);
  assert.equal(count, 3);
});
