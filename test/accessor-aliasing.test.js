'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

for (const name of ['union', 'intersect']) {
  test(`audit: ${name} retains a fresh getter-produced object with one input`, () => {
    const values = [];
    const source = {
      length: 1,
      get 0() {
        const value = { id: values.length };

        values.push(value);

        return value;
      }
    };
    const result = A[name](source);

    assert.equal(result.length, 1);
    assert.equal(result[0], values[0]);
    assert.equal(values.length, 1);
  });
  test(`audit: ${name} does not re-read an accessor that throws on its second read`, () => {
    let reads = 0;
    const source = {
      length: 1,
      get 0() {
        if (++reads > 1) throw Error('read twice');

        return 8;
      }
    };

    assert.deepEqual(A[name](source), [8]);
    assert.equal(reads, 1);
  });
  test(`audit: ${name} reads inherited values and holes once per input occurrence`, () => {
    const trace = [];
    const proto = {
      get 1() {
        trace.push('inherited');

        return 'b';
      }
    };
    const source = Object.assign(Object.create(proto), { 0: 'a', length: 3 });
    const observed = new Proxy(source, {
      get(t, key, receiver) {
        trace.push(`get:${String(key)}`);

        return Reflect.get(t, key, receiver);
      }
    });

    assert.deepEqual(A[name](observed), ['a', 'b', undefined]);
    assert.deepEqual(trace, ['get:length', 'get:0', 'get:1', 'inherited', 'get:2']);
  });
  test(`audit: ${name} captures values without cloning returned references`, () => {
    const value = { id: 7 };
    let reads = 0;
    const first = {
      length: 2,
      get 0() {
        reads++;

        return value;
      },
      1: value
    };
    const result = A[name](first, [value, value]);

    assert.equal(result.length, 2);
    assert.equal(result[0], value);
    assert.equal(result[1], value);
    assert.equal(reads, 1);
  });
  test(`audit: ${name} snapshots first input before later input getters mutate it`, () => {
    const first = [1];
    const second = {
      length: 1,
      get 0() {
        first[0] = 99;

        return 1;
      }
    };

    assert.deepEqual(A[name](first, second), [1]);
    assert.deepEqual(first, [99]);
  });
  test(`audit: ${name} captures input lengths before reading elements`, () => {
    const second = [2];
    const first = {
      length: 1,
      get 0() {
        second.push(3);

        return 2;
      }
    };

    assert.deepEqual(A[name](first, second), [2]);
  });
}

test('audit: union keeps the earliest extra signed-zero representatives', () => {
  const result = A.union([0], [-0, 0], [0, -0, -0]);

  assert.equal(result.length, 3);
  assert.ok(Object.is(result[0], 0));
  assert.ok(Object.is(result[1], -0));
  assert.ok(Object.is(result[2], 0));
});
test('audit: union snapshots later inputs as well as the first', () => {
  let reads = 0;
  const source = {
    length: 2,
    get 0() {
      reads++;

      return { id: 1 };
    },
    1: 'x'
  };
  const result = A.union(['x'], source);

  assert.equal(result.length, 2);
  assert.equal(result[0], 'x');
  assert.deepEqual(result[1], { id: 1 });
  assert.equal(reads, 1);
});
test('audit: same source argument is observed independently for each occurrence', () => {
  let calls = 0;
  const source = {
    length: 1,
    get 0() {
      return ++calls;
    }
  };

  assert.deepEqual(A.union(source, source), [1, 2]);
  assert.equal(calls, 2);
});
test('audit: multiset functions validate all inputs before reading any elements', () => {
  let reads = 0;
  const source = {
    length: 1,
    get 0() {
      reads++;

      return 1;
    }
  };

  for (const name of ['union', 'intersect', 'diff']) assert.throws(() => A[name](source, null), TypeError);
  assert.equal(reads, 0);
});
test('audit: asArray runtime preserves mixed and variable argument rules', () => {
  const items = [1, 2];

  assert.equal(A.asArray(items), items);
  assert.deepEqual(A.asArray(null), [null]);
  assert.equal(A.asArray(...[items]), items);
  assert.deepEqual(A.asArray(...[items, [3]]), [items, [3]]);
  assert.deepEqual(A.asArray(...[]), []);
});

for (const form of ['source-proxy', 'destination-proxy', 'two-proxies']) {
  for (const at of [0, 1, -1]) {
    test(`audit: insertAll snapshots ${form} alias at ${at}`, () => {
      const backing = [1, 2, 3];
      const destination = form === 'source-proxy' ? backing : new Proxy(backing, {});
      const source = form === 'destination-proxy' ? backing : new Proxy(backing, {});
      const expected = backing.slice();
      const position = at < 0 ? expected.length + at : at;

      expected.splice(position, 0, ...backing);
      assert.equal(A.insertAll(destination, at, source), destination);
      assert.deepEqual(backing, expected);
    });
  }
}

test('audit: insertAll proxied alias preserves original holes and materializes inserted holes', () => {
  const backing = [, 2, , 4];

  A.insertAll(backing, 1, new Proxy(backing, {}));
  assert.deepEqual(backing, [, undefined, 2, undefined, 4, 2, , 4]);
});
test('audit: insertAll validates self-alias capacity before inspecting billions of positions', () => {
  const backing = [];

  backing.length = 0xffffffff;
  const guarded = new Proxy(backing, {
    has() {
      return assert.fail('overflow should be rejected before inspecting source positions');
    },
    get(t, key, receiver) {
      if (/^\d+$/.test(String(key))) assert.fail('overflow should be rejected before reading source values');

      return Reflect.get(t, key, receiver);
    }
  });

  assert.throws(() => A.insertAll(guarded, 0, guarded), RangeError);
  assert.equal(backing.length, 0xffffffff);
  assert.equal(Object.keys(backing).length, 0);
});
test('audit: insertAll observes getter values before any library shift or insertion', () => {
  const destination = [1, 2];
  let reads = 0;
  const source = [1, 0];

  Object.defineProperty(source, 1, {
    get() {
      reads++;

      return destination[1];
    }
  });
  assert.deepEqual(A.insertAll(destination, 1, source), [1, 1, 2, 2]);
  assert.equal(reads, 1);
});
test('audit: insertAll leaves destination untouched when value capture fails', () => {
  const error = new Error('read');
  const source = [1, 2];

  Object.defineProperty(source, 1, {
    get() {
      throw error;
    }
  });
  const destination = [3, 4];

  assert.throws(
    () => A.insertAll(destination, 1, source),
    (e) => e === error
  );
  assert.deepEqual(destination, [3, 4]);
});
test('audit: insertAll snapshot has no source iteration or slice protocol', () => {
  const source = [1, , 2];

  source[Symbol.iterator] = () => assert.fail('iterator should not be used');
  source.slice = () => assert.fail('slice should not be used');
  assert.deepEqual(A.insertAll([0, 3], 1, source), [0, 1, undefined, 2, 3]);
  assert.equal(1 in source, false);
});

test('audit: insertAll clamps a captured boundary after a source getter shrinks the destination', () => {
  const destination = [1, 2, 3];
  const source = [0];

  Object.defineProperty(source, 0, {
    get() {
      destination.length = 0;

      return 8;
    }
  });
  assert.deepEqual(A.insertAll(destination, 3, source), [8]);
});
test('audit: insertAll retains the original boundary when source getters grow the destination', () => {
  const destination = [1];
  const source = [0];

  Object.defineProperty(source, 0, {
    get() {
      destination.push(3);

      return 2;
    }
  });
  assert.deepEqual(A.insertAll(destination, 99, source), [1, 2, 3]);
});
test('audit: insertAll rechecks capacity after source getter side effects', () => {
  const destination = [];
  const source = [0];

  Object.defineProperty(source, 0, {
    get() {
      destination.length = 0xffffffff;

      return 1;
    }
  });
  assert.throws(() => A.insertAll(destination, 0, source), RangeError);
  assert.equal(destination.length, 0xffffffff);
  assert.equal(Object.keys(destination).length, 0);
});
test('audit: insertAll captures source length before a getter appends more source values', () => {
  const source = [1];

  Object.defineProperty(source, 0, {
    get() {
      source.push(2);

      return 1;
    }
  });
  assert.deepEqual(A.insertAll([0, 3], 1, source), [0, 1, 3]);
});
test('audit: insertAll rejects a proxy source with an invalid reported length before writing', () => {
  const destination = [0];
  const source = new Proxy([], {
    get() {
      return 0.5;
    }
  });

  assert.throws(() => A.insertAll(destination, 0, source), TypeError);
  assert.deepEqual(destination, [0]);
});
