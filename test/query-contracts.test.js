'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

// Restore before assertions or asynchronous work: node:test itself uses arrays.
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

const collectors = ['findAll', 'findAllIndexes', 'searchAll'];

function expectedResult(name, values, indexes) {
  if (name === 'findAll') {
    return values;
  }

  if (name === 'findAllIndexes') {
    return indexes;
  }

  return indexes.map((index, i) => ({ value: values[i], index }));
}

for (const name of collectors) {
  for (const route of ['literal', 'predicate', 'compiled']) {
    test(`${name}: ${route} collection owns output slots despite inherited descriptors`, () => {
      for (const kind of ['setter', 'getter-only', 'readonly']) {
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
        const source = Object.assign(Object.create(null), { 0: 1, 79: 1, length: 80 });
        const target =
          route === 'literal' ? 1 : route === 'predicate' ? (v) => v === 1 : Array.from({ length: 16 }, (_, i) => i);
        const result = withOutputSlot('0', descriptor, () => A[name](source, target));

        assert.deepEqual(result, expectedResult(name, [1, 1], [0, 79]));
        assert.equal(writes, 0);
        assert.deepEqual(Object.getOwnPropertyDescriptor(result, '0'), {
          value: result[0],
          writable: true,
          enumerable: true,
          configurable: true
        });
      }
    });
  }
}

for (const name of ['removeAll', 'retainAll', 'replaceAll']) {
  test(`${name}: selection records survive an inherited output setter`, () => {
    const source = [1, 2, 1];
    let writes = 0;
    const result = withOutputSlot(
      '0',
      {
        set() {
          writes++;
        }
      },
      () => (name === 'replaceAll' ? A[name](source, 1, 9) : A[name](source, 1))
    );

    assert.equal(result, source);
    assert.deepEqual(source, name === 'removeAll' ? [2] : name === 'retainAll' ? [1, 1] : [9, 2, 9]);
    assert.equal(writes, 0);
  });
}

for (const name of collectors) {
  test(`${name}: callback-installed later output setter cannot intercept a captured match`, () => {
    let writes = 0;
    const source = [1, 2];
    const result = withOutputSlot('1', { value: 'initial', writable: true }, () =>
      A[name](source, (value, index) => {
        if (index === 1)
          Object.defineProperty(Array.prototype, '1', {
            configurable: true,
            set() {
              writes++;
            }
          });

        return true;
      })
    );

    assert.deepEqual(result, expectedResult(name, [1, 2], [0, 1]));
    assert.equal(writes, 0);
    assert.ok(Object.hasOwn(result, 1));
  });
}

// Positive controls: record fields are the public shape, not the internal presence flag.
for (const name of ['search', 'searchLast', 'searchAll']) {
  test(`${name}: an explicit undefined or predicate-matched hole is a record, not a miss`, () => {
    const input = [, undefined];
    const literal = A[name](input, A.literal(undefined));
    const predicate = A[name](input, () => true);

    assert.deepEqual(literal, name === 'searchAll' ? [{ value: undefined, index: 1 }] : { value: undefined, index: 1 });
    assert.deepEqual(
      predicate,
      name === 'searchAll'
        ? [
            { value: undefined, index: 0 },
            { value: undefined, index: 1 }
          ]
        : { value: undefined, index: name === 'searchLast' ? 1 : 0 }
    );
    for (const record of name === 'searchAll' ? predicate : [predicate]) {
      assert.deepEqual(Reflect.ownKeys(record), ['value', 'index']);
      assert.equal(Object.getPrototypeOf(record), Object.prototype);
    }

    assert.deepEqual(A[name](input, 5), name === 'searchAll' ? [] : undefined);
  });
}

for (const name of collectors) {
  test(`${name}: compiled and fallback targets agree on strict values and read order`, () => {
    const identity = {},
      callable = () => 'data',
      symbol = Symbol('key');
    const values = [NaN, undefined, null, -0, 0, false, '', 3, '3', 1n, symbol, identity, callable];

    // Every case reaches a full 64-position suffix. A harmless literal wrapper
    // forces callback-capable matching without adding a possible match.
    for (const offset of [0, 1, 16]) {
      const targets = Array.from({ length: 16 }, (_, i) => i).concat([NaN, undefined, null, false, '', 1n, symbol]);
      const run = (fallback) => {
        const events = [];
        const target = Object.assign(Object.create(null), { length: 80 });

        for (let i = 0; i < 80; i++) if (i % 5 !== 0) target[i] = values[i % values.length];
        const source = new Proxy(target, {
          has(object, key) {
            events.push(`has:${String(key)}`);

            return Reflect.has(object, key);
          },
          get(object, key) {
            events.push(`get:${String(key)}`);

            return Reflect.get(object, key);
          }
        });
        const query = fallback ? targets.concat(A.literal(Symbol('absent'))) : targets;

        return { result: A[name](source, query, offset), events, target };
      };

      const fast = run(false),
        fallback = run(true);
      const indexes = [];

      for (let i = offset; i < 80; i++) {
        if (Object.hasOwn(fast.target, i) && targets.some((target) => target === fast.target[i])) indexes.push(i);
      }

      const expected = expectedResult(
        name,
        indexes.map((index) => fast.target[index]),
        indexes
      );

      assert.deepEqual(fast.result, expected);
      assert.deepEqual(fallback.result, expected);
      assert.deepEqual(fast.events, fallback.events);
      assert.equal(fast.events.filter((event) => event === 'get:length').length, 1);
    }
  });
}

for (const name of collectors) {
  test(`${name}: late inherited predicates observe absent Proxy values`, () => {
    const alternatives = new Array(1);
    const seen = [];
    let absentReads = 0;
    const previous = Object.getOwnPropertyDescriptor(Array.prototype, '0');
    const object = Object.assign(Object.create(null), { length: 2 });

    Object.defineProperty(object, '0', {
      get() {
        Object.defineProperty(Array.prototype, '0', {
          configurable: true,
          writable: true,
          value(value, index) {
            seen.push([value, index]);

            return value === 7;
          }
        });

        return 9;
      }
    });
    const source = new Proxy(object, {
      get(target, key, receiver) {
        if (key === '1') {
          absentReads++;

          return 7;
        }

        return Reflect.get(target, key, receiver);
      }
    });
    let result;

    try {
      result = A[name](source, alternatives);
    } finally {
      if (previous) Object.defineProperty(Array.prototype, '0', previous);
      else delete Array.prototype[0];
    }

    assert.deepEqual(result, expectedResult(name, [7], [1]));
    assert.deepEqual(seen, [
      [9, 0],
      [7, 1]
    ]);
    assert.equal(absentReads, 1);
  });
  test(`${name}: removed inherited predicates do not force absent reads`, () => {
    const previous = Object.getOwnPropertyDescriptor(Array.prototype, '0');
    const alternatives = new Array(2);

    Object.defineProperty(alternatives, '1', {
      get() {
        Object.defineProperty(Array.prototype, '0', { configurable: true, writable: true, value: () => true });

        return 'literal';
      }
    });
    let absentReads = 0;
    const source = new Proxy(Object.assign(Object.create(null), { length: 1 }), {
      has(target, key) {
        delete Array.prototype[0];

        return Reflect.has(target, key);
      },
      get(target, key, receiver) {
        if (key === '0') absentReads++;

        return Reflect.get(target, key, receiver);
      }
    });
    let result;

    try {
      result = A[name](source, alternatives);
    } finally {
      if (previous) Object.defineProperty(Array.prototype, '0', previous);
      else delete Array.prototype[0];
    }

    assert.deepEqual(result, []);
    assert.equal(absentReads, 0);
  });
}

test('matching: compiled alternatives preserve a deleted match presence state', () => {
  for (const route of ['compiled', 'fallback']) {
    const source = Array.from({ length: 80 }, (_, index) => index);
    const alternatives = Array.from({ length: 16 }, (_, index) => index);
    let reads = 0;

    if (route === 'fallback') alternatives.push(A.literal(Symbol('unmatched')));
    Object.defineProperty(source, '0', {
      configurable: true,
      get() {
        reads++;
        delete source[0];

        return 0;
      }
    });
    const result = A.replaceAll(source, alternatives, 'replacement');

    assert.equal(result, source);
    assert.equal(reads, 1);
    assert.equal(source.length, 80);
    assert.equal(Object.hasOwn(source, 0), false, route + ' must not recreate the deleted match');
    for (let index = 1; index < 80; index++) {
      assert.equal(source[index], index < 16 ? 'replacement' : index, route + ' index ' + index);
    }
  }
});
