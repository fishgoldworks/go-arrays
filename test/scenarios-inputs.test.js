'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

// An explicit behavioural expectation per operation; this does not derive the
// expected result from the operation being tested or from private helpers.
const readers = {
  chunk: [(a) => A.chunk(a, 2), [[2, 1], [2]]],
  concat: [(a) => A.concat(a, [3]), [2, 1, 2, 3]],
  contains: [(a) => A.contains(a, 1), true],
  copy: [(a) => A.copy(a, 1), [1, 2]],
  count: [(a) => A.count(a, 2), 2],
  countBy: [
    (a) => A.countBy(a, (x) => x),
    new Map([
      [2, 2],
      [1, 1]
    ])
  ],
  diff: [(a) => A.diff(a, [2]), [1, 2]],
  filter: [(a) => A.filter(a, (x) => x === 2), [2, 2]],
  find: [(a) => A.find(a, 1), 1],
  findAll: [(a) => A.findAll(a, 2), [2, 2]],
  findAllIndexes: [(a) => A.findAllIndexes(a, 2), [0, 2]],
  findIndex: [(a) => A.findIndex(a, 1), 1],
  findLast: [(a) => A.findLast(a, 2), 2],
  findLastIndex: [(a) => A.findLastIndex(a, 2), 2],
  flat: [(a) => A.flat(a), [2, 1, 2]],
  forEach: [
    (a) => {
      const visits = [];

      assert.equal(
        A.forEach(a, (x) => visits.push(x)),
        a
      );

      return visits;
    },
    [2, 1, 2]
  ],
  getEach: [(a) => A.getEach(a, 'missing', null), [null, null, null]],
  groupBy: [
    (a) => A.groupBy(a, (x) => x),
    new Map([
      [2, [2, 2]],
      [1, [1]]
    ])
  ],
  includeBy: [(a) => A.includeBy(a, new Set([2]), (x) => x), [2, 2]],
  excludeBy: [(a) => A.excludeBy(a, new Set([2]), (x) => x), [1]],
  indexOf: [(a) => A.indexOf(a, 2), 0],
  indexOfSub: [(a) => A.indexOfSub(a, [1, 2]), 1],
  intersect: [(a) => A.intersect(a, [1, 2]), [2, 1]],
  iterator: [(a) => [...A.iterator(a)], [2, 1, 2]],
  keyBy: [
    (a) => A.keyBy(a, (_, i) => i),
    new Map([
      [0, 2],
      [1, 1],
      [2, 2]
    ])
  ],
  lastIndexOf: [(a) => A.lastIndexOf(a, 2), 2],
  lastIndexOfSub: [(a) => A.lastIndexOfSub(a, [2]), 2],
  map: [(a) => A.map(a, (x) => x * 2), [4, 2, 4]],
  orderBy: [(a) => A.orderBy(a, [{ select: (x) => x }]), [1, 2, 2]],
  partition: [(a) => A.partition(a, (x) => x === 2), [[2, 2], [1]]],
  pick: [(a) => A.pick(a, [-1, 1, 0]), [2, 1, 2]],
  search: [(a) => A.search(a, 2), { value: 2, index: 0 }],
  searchAll: [
    (a) => A.searchAll(a, 2),
    [
      { value: 2, index: 0 },
      { value: 2, index: 2 }
    ]
  ],
  searchLast: [(a) => A.searchLast(a, 2), { value: 2, index: 2 }],
  toArray: [(a) => A.toArray(a), [2, 1, 2]],
  union: [(a) => A.union(a, [3]), [2, 1, 2, 3]],
  unique: [(a) => A.unique(a), [2, 1]],
  uniqueBy: [(a) => A.uniqueBy(a, (x) => x), [2, 1]]
};
const mutations = {
  append: [(a) => A.append(a, 4), [2, 1, 2, 4]],
  appendAll: [(a) => A.appendAll(a, [4]), [2, 1, 2, 4]],
  fill: [(a) => A.fill(a, 4, 1, 2), [2, 4, 2]],
  insert: [(a) => A.insert(a, 1, 4), [2, 4, 1, 2]],
  insertAll: [(a) => A.insertAll(a, 1, [4]), [2, 4, 1, 2]],
  move: [(a) => A.move(a, 1, 2), [2, 2, 1]],
  remove: [(a) => A.remove(a, 2), [1, 2]],
  removeAll: [(a) => A.removeAll(a, 2), [1]],
  removeAt: [(a) => A.removeAt(a, [0, 2]), [1]],
  removeLast: [(a) => A.removeLast(a, 2), [2, 1]],
  removeRange: [(a) => A.removeRange(a, 1, 3), [2]],
  replace: [(a) => A.replace(a, 2, 4), [4, 1, 2]],
  replaceAll: [(a) => A.replaceAll(a, 2, 4), [4, 1, 4]],
  replaceLast: [(a) => A.replaceLast(a, 2, 4), [2, 1, 4]],
  retainAll: [(a) => A.retainAll(a, 2), [2, 2]],
  retainRange: [(a) => A.retainRange(a, 1, 3), [1, 2]],
  reverse: [
    (a) => {
      a[0] = 3;

      return A.reverse(a);
    },
    [2, 1, 3]
  ],
  shuffle: [(a) => A.shuffle(a), null],
  sort: [(a) => A.sort(a, (x, y) => x - y), [1, 2, 2]]
};

test('scenario registry accounts for every public export', () => {
  assert.deepEqual(
    Object.keys(A).sort(),
    [...Object.keys(readers), ...Object.keys(mutations), 'setEach', 'asArray', 'literal'].sort()
  );
});
const sources = {
  'null-prototype array-like': () => Object.assign(Object.create(null), { 0: 2, 1: 1, 2: 2, length: 3 }),
  'inherited indexed properties': () => Object.assign(Object.create({ 0: 2, 1: 1, 2: 2 }), { length: 3 }),
  'arguments object': () =>
    (function () {
      return arguments;
    })(2, 1, 2),
  Int16Array: () => new Int16Array([2, 1, 2]),
  'cross-realm array': () => vm.runInNewContext('[2, 1, 2]'),
  'frozen array': () => Object.freeze([2, 1, 2]),
  'read-only proxy': () =>
    new Proxy([2, 1, 2], {
      set() {
        return assert.fail('read-only operation attempted a write');
      },
      deleteProperty() {
        return assert.fail('read-only operation attempted deletion');
      },
      defineProperty() {
        return assert.fail('read-only operation attempted property definition');
      }
    })
};

for (const [name, [call, expected]] of Object.entries(readers)) {
  for (const [kind, create] of Object.entries(sources)) {
    test(`input matrix: ${name} reads ${kind}`, () => assert.deepEqual(call(create()), expected));
  }

  test(`input matrix: ${name} propagates length/access errors by identity`, () => {
    const failure = new Error(`length-${name}`);

    assert.throws(
      () =>
        call({
          get length() {
            throw failure;
          }
        }),
      (e) => e === failure
    );
    const valueFailure = new Error(`value-${name}`);

    assert.throws(
      () =>
        call({
          length: 3,
          get 0() {
            throw valueFailure;
          },
          get 1() {
            throw valueFailure;
          },
          get 2() {
            throw valueFailure;
          }
        }),
      (e) => e === valueFailure
    );
  });
  test(`input matrix: ${name} rejects invalid lengths without coercion`, () => {
    for (const length of [true, false, 0n, NaN, -Infinity, 0x100000000, Number.MAX_SAFE_INTEGER, Symbol('length')]) {
      assert.throws(() => call({ length }), TypeError);
    }

    let coerced = false;

    assert.throws(
      () =>
        call({
          length: {
            valueOf() {
              coerced = true;

              return 3;
            }
          }
        }),
      TypeError
    );
    assert.equal(coerced, false);
  });
}

for (const [name, [call, expected]] of Object.entries(mutations)) {
  test(`input matrix: ${name} preserves cross-realm target identity`, (t) => {
    if (name === 'shuffle') t.mock.method(Math, 'random', () => 0.999999);
    const a = vm.runInNewContext('[2, 1, 2]');

    assert.equal(call(a), a);
    assert.deepEqual(Array.from(a), expected ?? [2, 1, 2]);
  });
  test(`input matrix: ${name} surfaces frozen write errors`, (t) => {
    if (name === 'shuffle') t.mock.method(Math, 'random', () => 0);
    // reverse's preparatory write is not used here: test the actual operation.
    const a = Object.freeze(name === 'reverse' ? [3, 1, 2] : [2, 1, 2]);

    assert.throws(() => (name === 'reverse' ? A.reverse(a) : call(a)), TypeError);
    assert.deepEqual(a, name === 'reverse' ? [3, 1, 2] : [2, 1, 2]);
  });
}

test('input matrix: setEach accepts cross-realm arrays and retains row references', () => {
  const rows = vm.runInNewContext('[{id: 1}, {id: 2}]');
  const row = rows[0];

  assert.equal(A.setEach(rows, 'active', true), rows);
  assert.equal(rows[0], row);
  assert.deepEqual(
    Array.from(rows, (x) => x.active),
    [true, true]
  );
});
test('input matrix: setEach can mutate rows inside a frozen collection but not frozen rows', () => {
  const row = { active: false },
    rows = Object.freeze([row]);

  assert.equal(A.setEach(rows, 'active', true), rows);
  assert.equal(row.active, true);
  assert.throws(() => A.setEach([Object.freeze({ active: false })], 'active', true), TypeError);
});
for (const value of [null, undefined, false, NaN, 0n, Symbol('item'), new Set([1])]) {
  test(`scalar inputs: asArray and literal preserve ${String(value)} unchanged`, () => {
    assert.equal(A.asArray(value)[0], value);
    assert.equal(A.literal(value).value, value);
  });
}
