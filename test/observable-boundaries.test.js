'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

const invalidLengths = [
  '3',
  -1,
  1.5,
  NaN,
  Infinity,
  -Infinity,
  0x100000000,
  Number.MAX_SAFE_INTEGER,
  undefined,
  null,
  true,
  3n,
  Symbol('length'),
  {
    valueOf() {
      return assert.fail('invalid lengths must not be coerced');
    }
  }
];
const invalidLength = (error) => error instanceof TypeError && /\.length must be/.test(error.message);
const mutators = {
  append: (a) => A.append(a, 4),
  appendAll: (a) => A.appendAll(a, [4]),
  insert: (a) => A.insert(a, 1, 4),
  insertAll: (a) => A.insertAll(a, 1, [4]),
  fill: (a) => A.fill(a, 4),
  reverse: (a) => A.reverse(a),
  sort: (a) => A.sort(a),
  shuffle: (a) => A.shuffle(a),
  move: (a) => A.move(a, 0, 1),
  remove: (a) => A.remove(a, 1),
  removeLast: (a) => A.removeLast(a, 1),
  removeAll: (a) => A.removeAll(a, 1),
  removeAt: (a) => A.removeAt(a, 1),
  removeRange: (a) => A.removeRange(a, 0, 1),
  retainAll: (a) => A.retainAll(a, 1),
  retainRange: (a) => A.retainRange(a, 0, 1),
  replace: (a) => A.replace(a, 1, 4),
  replaceLast: (a) => A.replaceLast(a, 1, 4),
  replaceAll: (a) => A.replaceAll(a, 1, 4),
  setEach: (a) => A.setEach(a, 'id', 4)
};

for (const [name, call] of Object.entries(mutators)) {
  test(`observable boundaries: ${name} validates proxied target length before observation or writes`, (t) => {
    // A guard also makes the old Infinity shuffle terminate during the RED run.
    t.mock.method(Math, 'random', () => assert.fail('randomness used before validation'));
    for (const length of invalidLengths) {
      let reads = 0;
      const target = [1, 2, 3];
      const proxy = new Proxy(target, {
        get(object, key) {
          if (key === 'length') {
            reads++;

            return length;
          }

          assert.fail('read before validation');
        },
        has() {
          return assert.fail('presence test before validation');
        },
        set() {
          return assert.fail('write before validation');
        },
        deleteProperty() {
          return assert.fail('delete before validation');
        }
      });

      assert.throws(() => call(proxy), invalidLength);
      assert.equal(reads, 1);
      assert.deepEqual(target, [1, 2, 3]);
    }
  });
}

test('observable boundaries: mutators propagate an initial length getter failure unchanged', () => {
  for (const call of Object.values(mutators)) {
    const failure = new Error('length getter failed');
    const proxy = new Proxy([1, 2, 3], {
      get(target, key, receiver) {
        if (key === 'length') throw failure;

        return Reflect.get(target, key, receiver);
      }
    });

    assert.throws(
      () => call(proxy),
      (e) => e === failure
    );
  }
});

test('observable boundaries: append captures a valid proxied destination length once', () => {
  let reads = 0;
  const target = [1, 2];
  const proxy = new Proxy(target, {
    get(object, key, receiver) {
      if (key === 'length') {
        assert.equal(++reads, 1);

        return 2;
      }

      return Reflect.get(object, key, receiver);
    }
  });

  assert.equal(A.append(proxy, 3, 4), proxy);
  assert.deepEqual(target, [1, 2, 3, 4]);
});

test('observable boundaries: appendAll validates a proxied source length before reading or writing', () => {
  for (const length of invalidLengths) {
    const target = [1];
    let reads = 0;
    const source = new Proxy([2, 3], {
      get(object, key) {
        if (key === 'length') {
          reads++;

          return length;
        }

        assert.fail('source item read before validation');
      }
    });

    assert.throws(() => A.appendAll(target, source), invalidLength);
    assert.equal(reads, 1);
    assert.deepEqual(target, [1]);
  }
});

test('observable boundaries: appendAll keeps a valid source length snapshot and getter order', () => {
  const events = [];
  const source = new Proxy([2, 3], {
    get(object, key, receiver) {
      if (key === 'length') {
        assert.equal(events.length, 0);
        events.push('length');

        return 2;
      }

      events.push(key);

      return Reflect.get(object, key, receiver);
    }
  });

  assert.deepEqual(A.appendAll([1], source), [1, 2, 3]);
  assert.deepEqual(events, ['length', '0', '1']);
});

// Source predicates can change the destination's observable length before the
// later mutation phase. Trap budgets prevent old unbounded loops in RED runs.
function phaseTarget() {
  let changed = false;
  let operations = 0;
  let writes = 0;
  const target = [1, 2, 3];
  const guard = () => assert.ok(++operations <= 100, 'unbounded mutation guard');
  const proxy = new Proxy(target, {
    get(object, key, receiver) {
      guard();

      return key === 'length' && changed ? '3' : Reflect.get(object, key, receiver);
    },
    has(object, key) {
      guard();

      return Reflect.has(object, key);
    },
    set() {
      writes++;
      assert.fail('mutation must validate length before writes');
    },
    deleteProperty() {
      writes++;
      assert.fail('mutation must validate length before deletes');
    }
  });

  return {
    proxy,
    change() {
      changed = true;
    },
    assertUntouched() {
      assert.equal(writes, 0);
      assert.deepEqual(target, [1, 2, 3]);
    }
  };
}

for (const name of ['remove', 'removeLast', 'removeAll', 'retainAll']) {
  test(`observable boundaries: ${name} revalidates destination length after matching`, () => {
    const state = phaseTarget();

    assert.throws(
      () =>
        A[name](state.proxy, () => {
          state.change();

          return true;
        }),
      invalidLength
    );
    state.assertUntouched();
  });
}

test('observable boundaries: removeAt revalidates destination length after index getters', () => {
  const state = phaseTarget();
  const indexes = [0];

  Object.defineProperty(indexes, 0, {
    get() {
      state.change();

      return 0;
    }
  });
  assert.throws(() => A.removeAt(state.proxy, indexes), invalidLength);
  state.assertUntouched();
});
test('observable boundaries: insertAll revalidates destination length after source getters', () => {
  const state = phaseTarget();
  const values = [4];

  Object.defineProperty(values, 0, {
    get() {
      state.change();

      return 4;
    }
  });
  assert.throws(() => A.insertAll(state.proxy, 1, values), invalidLength);
  state.assertUntouched();
});
for (const name of ['replace', 'replaceLast', 'replaceAll']) {
  test(`observable boundaries: ${name} revalidates destination length before replacement`, () => {
    const state = phaseTarget();

    assert.throws(
      () =>
        A[name](
          state.proxy,
          () => {
            state.change();

            return true;
          },
          () => assert.fail('replacement callback ran before length revalidation')
        ),
      invalidLength
    );
    state.assertUntouched();
  });
  test(`observable boundaries: ${name} revalidates destination length after replacement callback`, () => {
    const state = phaseTarget();

    assert.throws(
      () =>
        A[name](state.proxy, 1, () => {
          state.change();

          return 4;
        }),
      invalidLength
    );
    state.assertUntouched();
  });
}

test('observable boundaries: orderBy validates the rule-list length before allocation or observation', () => {
  for (const length of invalidLengths) {
    const rules = new Proxy([], {
      get(object, key) {
        if (key === 'length') {
          return length;
        }

        assert.fail('ordering rule read before length validation');
      }
    });

    assert.throws(() => A.orderBy([], rules), invalidLength);
  }
});
test('observable boundaries: orderBy reads the valid rule-list length once', () => {
  let reads = 0;
  const rules = new Proxy([{ select: (value) => value }], {
    get(object, key, receiver) {
      if (key === 'length') {
        assert.equal(++reads, 1);

        return 1;
      }

      return Reflect.get(object, key, receiver);
    }
  });

  assert.deepEqual(A.orderBy([2, 1], rules), [1, 2]);
});
for (const name of ['getEach', 'setEach']) {
  test(`observable boundaries: ${name} snapshots a nonempty path length exactly once`, () => {
    let reads = 0;
    const path = new Proxy(['name'], {
      get(object, key, receiver) {
        if (key === 'length') {
          return ++reads === 1 ? 1 : 0;
        }

        return Reflect.get(object, key, receiver);
      }
    });
    const rows = [{ name: 'old' }];

    assert.doesNotThrow(() => {
      if (name === 'getEach') assert.deepEqual(A.getEach(rows, path), ['old']);
      else {
        assert.equal(A.setEach(rows, path, 'new'), rows);
        assert.deepEqual(rows, [{ name: 'new' }]);
      }
    });
    assert.equal(reads, 1);
    assert.equal(Object.hasOwn(rows[0], 'undefined'), false);
  });
  test(`observable boundaries: ${name} rejects an empty snapshot before traversing rows`, () => {
    let reads = 0;
    const path = new Proxy(['name'], {
      get(object, key) {
        if (key === 'length') {
          reads++;

          return 0;
        }

        assert.fail('empty path must not be traversed');
      }
    });
    const rows = new Proxy([{}], {
      get(object, key, receiver) {
        if (key === '0') assert.fail('row visited with an empty path');

        return Reflect.get(object, key, receiver);
      }
    });

    assert.throws(() => A[name](rows, path, 'new'), /property path cannot be empty/);
    assert.equal(reads, 1);
  });
}
