'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');
const identity = (value) => value;

for (const name of ['groupBy', 'excludeBy', 'includeBy']) {
  test(`${name} is a public function`, () => assert.equal(typeof A[name], 'function'));
}

test('groupBy retains all records with first-key and source ordering', () => {
  const a = { team: 'b', id: 1 },
    b = { team: 'a', id: 2 },
    c = { team: 'b', id: 3 };
  const source = Object.freeze([a, b, c]);
  const groups = A.groupBy(source, (x) => x.team);

  assert.ok(groups instanceof Map);
  assert.deepEqual(
    [...groups],
    [
      ['b', [a, c]],
      ['a', [b]]
    ]
  );
  assert.equal(groups.get('b')[1], c);
  groups.get('b').pop();
  assert.equal(source.length, 3);
});

test('groupBy uses SameValueZero keys and object identity', () => {
  const object = {},
    other = {};
  const input = [NaN, NaN, -0, 0, object, other, object, undefined, null];
  const groups = A.groupBy(input, identity);

  assert.equal(groups.size, 6);
  assert.equal(groups.get(NaN).length, 2);
  assert.equal(groups.get(0).length, 2);
  assert.deepEqual(groups.get(object), [object, object]);
  assert.deepEqual(groups.get(other), [other]);
});

test('groupBy does not treat group keys as object property names', () => {
  assert.deepEqual(
    [...A.groupBy(['__proto__', 'constructor', 'prototype'], identity)],
    [
      ['__proto__', ['__proto__']],
      ['constructor', ['constructor']],
      ['prototype', ['prototype']]
    ]
  );
});

for (const name of ['groupBy', 'includeBy', 'excludeBy']) {
  const call = (source, selector) =>
    name === 'groupBy' ? A[name](source, selector) : A[name](source, [1, 2, 3], selector);

  test(`${name} skips holes and invokes selectors once with this and original indexes`, () => {
    const source = [, 1, , 2],
      calls = [];

    call(source, function (value, index, array) {
      assert.equal(this, source);
      assert.equal(array, source);
      calls.push([value, index]);

      return value;
    });
    assert.deepEqual(calls, [
      [1, 1],
      [2, 3]
    ]);
  });
  test(`${name} supports noniterable array-like input`, () => {
    const source = { 0: 1, 2: 2, length: 3 };
    const result = call(source, identity);

    if (name === 'groupBy')
      assert.deepEqual(
        [...result],
        [
          [1, [1]],
          [2, [2]]
        ]
      );
    else assert.deepEqual(result, name === 'includeBy' ? [1, 2] : []);
  });
  test(`${name} reads length once and each present item once`, () => {
    let lengthReads = 0,
      itemReads = 0;
    const source = {
      get length() {
        lengthReads++;

        return 1;
      },
      get 0() {
        itemReads++;

        return 1;
      }
    };

    call(source, identity);
    assert.equal(lengthReads, 1);
    assert.equal(itemReads, 1);
  });
  test(`${name} snapshots source length but observes deletion of later slots`, () => {
    const input = [1, 2, 3],
      visited = [];

    call(input, (value, index) => {
      visited.push(value);
      if (!index) {
        delete input[1];
        input.push(4);
      }

      return value;
    });
    assert.deepEqual(visited, [1, 3]);
  });
  test(`${name} validates selectors even for empty input`, () => {
    assert.throws(() => call([], null), TypeError);
  });
  test(`${name} propagates selector errors unchanged`, () => {
    const error = new Error('selector');

    assert.throws(
      () =>
        call([1], () => {
          throw error;
        }),
      (actual) => actual === error
    );
  });
  for (const input of [null, undefined, 1, () => 1, {}, { length: -1 }, { length: 1.5 }]) {
    test(`${name} rejects invalid source ${typeof input}:${String(input)}`, () => {
      assert.throws(() => call(input, identity), TypeError);
    });
  }
}

test('includeBy and excludeBy filter by membership rather than occurrence counts', () => {
  const source = [{ id: 1 }, { id: 1 }, { id: 2 }];

  assert.deepEqual(
    A.includeBy(source, [1], (x) => x.id),
    source.slice(0, 2)
  );
  assert.deepEqual(
    A.excludeBy(source, [1], (x) => x.id),
    source.slice(2)
  );
  assert.equal(A.includeBy(source, [1], (x) => x.id)[0], source[0]);
  assert.deepEqual(A.diff([1, 1, 2], [1]), [1, 2]);
});

for (const name of ['includeBy', 'excludeBy']) {
  test(`${name} duplicates in the key list do not alter output multiplicity`, () => {
    assert.deepEqual(A[name]([1, 1, 2], [1, 1], identity), name === 'includeBy' ? [1, 1] : [2]);
  });
  test(`${name} supports Set and generator keys`, () => {
    const expected = name === 'includeBy' ? [1, 3] : [2];

    assert.deepEqual(A[name]([1, 2, 3], new Set([1, 3]), identity), expected);
    function* keys() {
      yield 1;
      yield 3;
    }

    assert.deepEqual(A[name]([1, 2, 3], keys(), identity), expected);
  });
  test(`${name} ignores holes in key arrays rather than adding undefined`, () => {
    const result = A[name]([undefined, 1, 2], [, 1], identity);

    assert.deepEqual(result, name === 'includeBy' ? [1] : [undefined, 2]);
  });
  test(`${name} snapshots key membership before callbacks`, () => {
    const keys = new Set([1]);
    const result = A[name]([1, 2], keys, (value) => {
      keys.add(2);
      keys.delete(1);

      return value;
    });

    assert.deepEqual(result, name === 'includeBy' ? [1] : [2]);
  });
  test(`${name} reads iterable key method once and consumes once`, () => {
    let reads = 0,
      calls = 0;
    const keys = {
      get [Symbol.iterator]() {
        reads++;

        return function* () {
          calls++;
          yield 1;
        };
      }
    };

    A[name]([1], keys, identity);
    assert.equal(reads, 1);
    assert.equal(calls, 1);
  });
  test(`${name} supports array-like key lists and string collections`, () => {
    const keys = { 1: 'b', length: 2 };

    assert.deepEqual(A[name]('abc', keys, identity), name === 'includeBy' ? ['b'] : ['a', 'c']);
  });
  test(`${name} uses SameValueZero and identity without coercion`, () => {
    const key = {
        toString() {
          throw new Error('coerced');
        }
      },
      other = {};
    const source = [NaN, -0, 0, key, other];
    const result = A[name](source, [NaN, 0, key], identity);

    assert.deepEqual(result, name === 'includeBy' ? [NaN, -0, 0, key] : [other]);
  });
  test(`${name} empty key collection and empty source are well-defined`, () => {
    assert.deepEqual(A[name]([], [], identity), []);
    assert.deepEqual(A[name]([1, 2], [], identity), name === 'includeBy' ? [] : [1, 2]);
  });
  test(`${name} snapshots array-like key length and reads each present key once`, () => {
    let lengths = 0,
      values = 0;
    const keys = {
      get length() {
        lengths++;

        return 1;
      },
      get 0() {
        values++;

        return 1;
      }
    };

    A[name]([1], keys, identity);
    assert.equal(lengths, 1);
    assert.equal(values, 1);
  });
  test(`${name} validates keys even when source is empty`, () => {
    for (const keys of [null, undefined, 2, () => 1, {}, { length: -1 }]) {
      assert.throws(() => A[name]([], keys, identity), TypeError);
    }
  });
  test(`${name} propagates iterable errors without running selectors`, () => {
    const error = new Error('iterator');
    let selected = 0;

    function* keys() {
      yield 1;
      throw error;
    }

    assert.throws(
      () =>
        A[name]([1], keys(), () => {
          selected++;
        }),
      (actual) => actual === error
    );
    assert.equal(selected, 0);
  });
}

for (const name of ['includeBy', 'excludeBy']) {
  test(name + ': callable iterable keys ignore arity and read the iterator once', () => {
    let reads = 0;
    let iterations = 0;
    let selected = 0;
    const keys = function () {
      assert.fail('The iterable function itself must not be invoked.');
    };

    Object.defineProperty(keys, 'length', {
      get() {
        return assert.fail('Function arity is not a collection length.');
      }
    });
    Object.defineProperty(keys, Symbol.iterator, {
      get() {
        reads++;

        return function* () {
          assert.equal(this, keys);
          iterations++;
          yield 1;
          yield 3;
        };
      }
    });
    let result;

    assert.doesNotThrow(() => {
      result = A[name]([1, 2, 3], keys, (value) => {
        selected++;

        return value;
      });
    });

    assert.deepEqual(result, name === 'includeBy' ? [1, 3] : [2]);
    assert.equal(reads, 1);
    assert.equal(iterations, 1);
    assert.equal(selected, 3);
    assert.throws(() => A[name]([], () => 1, identity), TypeError);
  });

  test(name + ': callable iterable proxies retain the iterator receiver', () => {
    let reads = 0;
    let keys;
    const target = function () {
      assert.fail('The callable collection must not be invoked.');
    };

    target[Symbol.iterator] = function* () {
      assert.equal(this, keys);
      yield 1;
    };

    keys = new Proxy(target, {
      has() {
        return assert.fail('Callable key collections must not probe array-like properties.');
      },
      get(object, key, receiver) {
        assert.equal(key, Symbol.iterator);
        reads++;

        return Reflect.get(object, key, receiver);
      }
    });

    assert.deepEqual(A[name]([1, 2], keys, identity), name === 'includeBy' ? [1] : [2]);
    assert.equal(reads, 1);
  });

  test(name + ': callable iterable failures precede source selectors', () => {
    const failure = new Error('callable iterator failed');
    let selected = 0;
    const keys = Object.assign(function () {}, {
      *[Symbol.iterator]() {
        yield 1;
        throw failure;
      }
    });

    assert.throws(
      () =>
        A[name]([1, 2], keys, () => {
          selected++;
        }),
      (error) => error === failure
    );
    assert.equal(selected, 0);
  });
}
