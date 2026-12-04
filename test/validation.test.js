'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');
const calls = {
  append: (a) => A.append(a, 1),
  appendAll: (a) => A.appendAll(a, [1]),
  insert: (a) => A.insert(a, 0, 1),
  insertAll: (a) => A.insertAll(a, 0, [1]),
  fill: (a) => A.fill(a, 1),
  reverse: (a) => A.reverse(a),
  sort: (a) => A.sort(a),
  shuffle: (a) => A.shuffle(a),
  remove: (a) => A.remove(a, 1),
  removeLast: (a) => A.removeLast(a, 1),
  removeAll: (a) => A.removeAll(a, 1),
  removeAt: (a) => A.removeAt(a, 0),
  removeRange: (a) => A.removeRange(a, 0),
  retainAll: (a) => A.retainAll(a, 1),
  retainRange: (a) => A.retainRange(a, 0),
  replace: (a) => A.replace(a, 1, 2),
  replaceLast: (a) => A.replaceLast(a, 1, 2),
  replaceAll: (a) => A.replaceAll(a, 1, 2),
  setEach: (a) => A.setEach(a, 'value', 1)
};

for (const [name, call] of Object.entries(calls)) {
  test(`${name} rejects non-array mutation targets`, () => {
    for (const value of [null, undefined, 'a', new Uint8Array([1]), { 0: 1, length: 1 }])
      assert.throws(() => call(value), TypeError);
  });
}

const readCalls = {
  contains: (a) => A.contains(a, 1),
  copy: (a) => A.copy(a),
  count: (a) => A.count(a, 1),
  filter: (a) => A.filter(a, () => true),
  map: (a) => A.map(a, (x) => x),
  forEach: (a) => A.forEach(a, () => {}),
  find: (a) => A.find(a, 1),
  findLast: (a) => A.findLast(a, 1),
  findIndex: (a) => A.findIndex(a, 1),
  findLastIndex: (a) => A.findLastIndex(a, 1),
  findAll: (a) => A.findAll(a, 1),
  findAllIndexes: (a) => A.findAllIndexes(a, 1),
  search: (a) => A.search(a, 1),
  searchLast: (a) => A.searchLast(a, 1),
  searchAll: (a) => A.searchAll(a, 1),
  indexOf: (a) => A.indexOf(a, 1),
  lastIndexOf: (a) => A.lastIndexOf(a, 1),
  indexOfSub: (a) => A.indexOfSub(a, [1]),
  lastIndexOfSub: (a) => A.lastIndexOfSub(a, [1]),
  flat: (a) => A.flat(a),
  iterator: (a) => A.iterator(a),
  pick: (a) => A.pick(a, [0]),
  toArray: (a) => A.toArray(a),
  unique: (a) => A.unique(a),
  getEach: (a) => A.getEach(a, 'value')
};

for (const [name, call] of Object.entries(readCalls)) {
  test(`${name} validates array-like inputs without silent coercion`, () => {
    for (const value of [
      null,
      undefined,
      {},
      1,
      () => {},
      { length: -1 },
      { length: 1.5 },
      { length: '1' },
      { length: Infinity }
    ]) {
      assert.throws(() => call(value), TypeError);
    }

    assert.doesNotThrow(() => call({ 0: 1, length: 1 }));
  });
}

for (const name of [
  'indexOf',
  'lastIndexOf',
  'findIndex',
  'findLastIndex',
  'findAllIndexes',
  'count',
  'search',
  'searchLast'
]) {
  test(`${name} rejects malformed index configuration`, () => {
    for (const index of [0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])
      assert.throws(() => A[name]([], 1, index), RangeError);
    assert.throws(() => A[name]([], 1, '0'), TypeError);
  });
}

test('ordinary no-match searches return normal negative results', () => {
  assert.equal(A.indexOf([1], {}), -1);
  assert.equal(A.contains([1], {}), false);
  assert.equal(A.find([1], {}), undefined);
  assert.deepEqual(A.findAll([1], {}), []);
});
test('writing to a frozen array surfaces the runtime error', () => {
  assert.throws(() => A.append(Object.freeze([1]), 2), TypeError);
  assert.throws(() => A.fill(Object.freeze([1]), 2), TypeError);
});
