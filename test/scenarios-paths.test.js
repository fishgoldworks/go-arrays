'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

const malformed = [
  '.',
  '.a',
  'a.',
  'a..b',
  '[]',
  '[01]',
  '[-1]',
  '[+1]',
  '[1.0]',
  '[x]',
  '["x"]',
  "['x']",
  'a[0]x',
  'a]',
  'a[',
  'a[0].',
  'a.[0]',
  'a[0]]'
];

for (const path of malformed) {
  test(`path grammar rejects ${JSON.stringify(path)} before row access`, () => {
    const source = {
      length: 1,
      get 0() {
        return assert.fail('row read before path validation');
      }
    };

    assert.throws(() => A.getEach(source, path), SyntaxError);
    const rows = [{}];

    assert.throws(() => A.setEach(rows, path, 1), SyntaxError);
    assert.deepEqual(rows, [{}]);
  });
}

for (const path of [
  '__proto__',
  'constructor',
  'prototype',
  'a.__proto__.x',
  'a.constructor.x',
  'a.prototype.x',
  ['a', '__proto__', 'x'],
  ['constructor'],
  ['prototype']
]) {
  test(`path security rejects every forbidden segment form ${JSON.stringify(path)}`, () => {
    const rows = [{ a: {} }];

    assert.throws(() => A.setEach(rows, path, 1), TypeError);
    assert.deepEqual(rows, [{ a: {} }]);
    assert.throws(() => A.getEach(rows, path), TypeError);
  });
}

test('path grammar rejects numeric overflow in strings and key arrays without property coercion', () => {
  assert.throws(() => A.getEach([], '[9007199254740992]'), RangeError);
  assert.throws(() => A.setEach([{}], [Infinity], 1), RangeError);
  const key = {
    toString() {
      return assert.fail('path key coerced');
    }
  };

  assert.throws(() => A.getEach([], [key]), TypeError);
  for (const path of [null, undefined, false, 1n, {}]) assert.throws(() => A.getEach([], path), TypeError);
});
test('path grammar supports empty and punctuated keys only when explicitly escaped', () => {
  const rows = [{ '': { 'x.y[0]': 4 }, 'a.b': 1, a: { b: 2 } }];

  assert.deepEqual(A.getEach(rows, ['', 'x.y[0]']), [4]);
  assert.deepEqual(A.getEach(rows, ['a.b']), [1]);
  assert.deepEqual(A.getEach(rows, 'a.b'), [2]);
  A.setEach(rows, ['', 'x.y[0]'], 5);
  assert.equal(rows[0]['']['x.y[0]'], 5);
});
test('path keys are snapshotted before row access and never mutate the caller tuple', () => {
  const keys = ['a', 'b'];
  const input = [
    {
      get a() {
        keys[1] = 'c';

        return { b: 1, c: 9 };
      }
    },
    { a: { b: 2, c: 8 } }
  ];

  assert.deepEqual(A.getEach(input, keys), [1, 2]);
  const frozen = Object.freeze(['a', 'b']);

  A.setEach([{ a: {} }], frozen, 1);
  assert.deepEqual(frozen, ['a', 'b']);
});
test('path values distinguish absent, undefined, null, false, zero and empty string', () => {
  const fallback = {};
  const rows = [{}, { value: undefined }, { value: null }, { value: false }, { value: 0 }, { value: '' }];
  const values = A.getEach(rows, 'value', fallback);

  assert.deepEqual(values, [fallback, fallback, null, false, 0, '']);
  assert.equal(values[0], values[1]);
});
test('getEach densifies missing rows with the same literal fallback without invoking it', () => {
  const fallback = () => assert.fail('default invoked');
  const rows = new Array(2);

  assert.deepEqual(A.getEach(rows, 'a.b', fallback), [fallback, fallback]);
});
test('getEach can read boxed primitive own properties but not their inherited methods', () => {
  assert.deepEqual(A.getEach(['ab', '', null, 1], 'length', -1), [2, 0, -1, -1]);
  assert.deepEqual(A.getEach(['ab', 'cd'], 0), ['a', 'c']);
  assert.deepEqual(A.getEach([{}, []], 'toString', 'missing'), ['missing', 'missing']);
});
test('getEach reads each own accessor once and does not evaluate inherited accessors', () => {
  let reads = 0;
  const inherited = Object.create({
    get value() {
      return assert.fail('inherited getter');
    }
  });

  assert.deepEqual(
    A.getEach(
      [
        {
          get value() {
            reads++;

            return 3;
          }
        },
        inherited
      ],
      'value',
      null
    ),
    [3, null]
  );
  assert.equal(reads, 1);
});
test('setEach respects own setters and creates ordinary enumerable writable properties', () => {
  const seen = [],
    row = {
      set value(value) {
        seen.push(value);
      }
    };

  A.setEach([row], 'value', 3);
  assert.deepEqual(seen, [3]);
  const second = {};

  A.setEach([second], 'value', 4);
  assert.deepEqual(Object.getOwnPropertyDescriptor(second, 'value'), {
    value: 4,
    writable: true,
    enumerable: true,
    configurable: true
  });
});
test('setEach never traverses inherited getters or reuses inherited object references', () => {
  const shared = {},
    prototype = {
      existing: shared,
      get missing() {
        return assert.fail('inherited getter');
      }
    };
  const row = Object.create(prototype);

  A.setEach([row], 'existing.x', 1);
  A.setEach([row], 'missing.x', 2);
  assert.notEqual(row.existing, shared);
  assert.deepEqual(shared, {});
  assert.ok(Object.hasOwn(row, 'existing'));
  assert.ok(Object.hasOwn(row, 'missing'));
});
test('setEach creates arrays only for canonical actual array indexes', () => {
  const rows = [{}];

  A.setEach(rows, 'items[1].value', 3);
  assert.deepEqual(rows, [{ items: [, { value: 3 }] }]);
  const others = [{}];

  A.setEach(others, ['items', '4294967295', 'value'], 4);
  assert.equal(Array.isArray(others[0].items), false);
  assert.equal(others[0].items['4294967295'].value, 4);
  A.setEach(others, ['negative', -1], 5);
  assert.deepEqual(others[0].negative, { '-1': 5 });
});
test('setEach supports symbol keys named like forbidden strings without coercing them', () => {
  const symbol = Symbol('__proto__'),
    rows = [{}];

  A.setEach(rows, [symbol, 'x'], 1);
  assert.deepEqual(A.getEach(rows, [symbol, 'x']), [1]);
});
test('setEach skips holes, snapshots row count and uses the same assigned object reference', () => {
  const value = {},
    rows = [{}, , {}];

  A.setEach(rows, 'options', value);
  assert.equal(1 in rows, false);
  assert.equal(rows[0].options, value);
  assert.equal(rows[2].options, value);
  const other = [];

  other.push({
    set value(_) {
      other.push({});
    }
  });
  A.setEach(other, 'value', 1);
  assert.deepEqual(other[1], {});
});
test('setEach propagates failures and preserves earlier row writes without rollback', () => {
  const failure = new Error('setter');
  const rows = [
    { value: 1 },
    {
      set value(_) {
        throw failure;
      }
    },
    { value: 3 }
  ];

  assert.throws(
    () => A.setEach(rows, 'value', 9),
    (e) => e === failure
  );
  assert.equal(rows[0].value, 9);
  assert.equal(rows[2].value, 3);
});
test('setEach rejects nonextensible containers and readonly leaves without swallowing runtime errors', () => {
  assert.throws(() => A.setEach([Object.preventExtensions({})], 'x', 1), TypeError);
  assert.throws(() => A.setEach([Object.freeze({ x: 0 })], 'x', 1), TypeError);
  for (const row of [Object.prototype, Array.prototype, Function.prototype, null, 1, 'x', () => {}]) {
    assert.throws(() => A.setEach([row], 'x', 1), TypeError);
  }
});
test('path traversal propagates proxy descriptor and define errors by identity', () => {
  const error = new Error('descriptor');
  const a = new Proxy(
    {},
    {
      getOwnPropertyDescriptor() {
        throw error;
      }
    }
  );

  assert.throws(
    () => A.getEach([a], 'x'),
    (e) => e === error
  );
  const b = new Proxy(
    {},
    {
      defineProperty() {
        throw error;
      }
    }
  );

  assert.throws(
    () => A.setEach([b], 'x', 1),
    (e) => e === error
  );
});
