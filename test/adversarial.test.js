'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

test('count captures property existence before getters run, like other literal searches', () => {
  function source() {
    const array = [1];

    Object.defineProperty(array, 0, {
      configurable: true,
      get() {
        delete array[0];

        return 1;
      }
    });

    return array;
  }

  assert.equal(A.indexOf(source(), 1), 0);
  assert.equal(A.count(source(), 1), 1);
});
test('sparse property-key paths are invalid configuration', () => {
  assert.throws(() => A.getEach([], new Array(1)), TypeError);
  assert.throws(() => A.setEach([{}], ['x', , 'y'], 1), TypeError);
});
test('mutators reject array length overflow before writing', () => {
  for (const call of [(a) => A.append(a, 1), (a) => A.appendAll(a, [1]), (a) => A.insertAll(a, 0, [1])]) {
    const input = [];

    input.length = 0xffffffff;
    assert.throws(() => call(input), RangeError);
    assert.equal(input.length, 0xffffffff);
    assert.equal(Object.keys(input).length, 0);
  }
});
test('removeAt rejects mixed index forms and pick rejects non-array index lists', () => {
  assert.throws(() => A.removeAt([1], [0], 1), TypeError);
  assert.throws(() => A.pick([1], { 0: 0, length: 1 }), TypeError);
});
test('insertion requires an index even for an empty input', () => {
  assert.throws(() => A.insert([]), TypeError);
  assert.throws(() => A.insertAll([]), TypeError);
});
test('shifting an all-hole suffix retains its final array length', () => {
  const input = new Array(3);

  A.insertAll(input, 1, [9]);
  assert.deepEqual(input, [, 9, , ,]);
});
test('shuffle can leave a slot in place and move holes in either direction', (t) => {
  t.mock.method(Math, 'random', () => 0.9999);
  assert.deepEqual(A.shuffle([1, , 3]), [1, , 3]);
  t.mock.method(Math, 'random', () => 0);
  const input = [1, 2, ,];

  A.shuffle(input);
  assert.deepEqual(input, [2, , 1]);
});
test('cross-realm arrays remain supported mutation targets', () => {
  const input = vm.runInNewContext('[1, 2]');

  A.appendAll(input, [3]);
  assert.equal(input.length, 3);
  assert.equal(input[2], 3);
});
test('property paths support root brackets and direct numeric/symbol keys', () => {
  const key = Symbol('key');

  assert.deepEqual(A.getEach([[{ x: 1 }]], '[0].x'), [1]);
  assert.deepEqual(A.getEach([{ 0: 1 }], 0), [1]);
  assert.deepEqual(A.getEach([{ [key]: 1 }], key), [1]);
  const input = [{}];

  A.setEach(input, [0, 'x'], 2);
  assert.deepEqual(input, [{ 0: { x: 2 } }]);
});
test('setEach does not invoke inherited setters when creating an own property', () => {
  let called = false;
  const item = Object.create({
    set child(value) {
      called = true;
    }
  });

  A.setEach([item], 'child.x', 1);
  assert.equal(called, false);
  assert.equal(item.child.x, 1);
});
test('accessor failures and equality callback errors are not swallowed', () => {
  const error = new Error('user code');
  const input = [
    {
      get value() {
        throw error;
      }
    }
  ];

  assert.throws(
    () => A.getEach(input, 'value'),
    (e) => e === error
  );
  assert.throws(
    () =>
      A.unique([1, 2], () => {
        throw error;
      }),
    (e) => e === error
  );
});
test('equality distinguishes unequal key sets and opaque class instances', () => {
  class Item {
    constructor(value) {
      this.value = value;
    }
  }
  assert.equal(A.unique([{ x: 1 }, { y: 1 }, { x: 1, y: 1 }]).length, 3);
  assert.equal(A.unique([new Item(1), new Item(1)]).length, 2);
  const opaque = new Item(1);

  assert.equal(A.unique([opaque, opaque]).length, 1);
});
test('replacement ignores positions removed by an earlier replacement callback', () => {
  const input = [1, 1];

  A.replaceAll(input, 1, (_, index) => {
    if (index === 0) input.length = 1;

    return 2;
  });
  assert.deepEqual(input, [2]);
});
test('source additions are not scanned by predicate counting', () => {
  const input = [1];

  assert.equal(
    A.count(input, () => {
      input.push(1);

      return true;
    }),
    1
  );
});

test('alternative target arrays do not depend on an input-owned slice method', () => {
  const alternatives = [1, 3];

  alternatives.slice = null;
  assert.deepEqual(A.findAll([1, 2, 3], alternatives), [1, 3]);
});
test('self-insertion does not depend on an input-owned slice method', () => {
  const input = [1, 2];

  input.slice = null;
  A.insertAll(input, 1, input);
  assert.deepEqual(Array.from(input), [1, 1, 2, 2]);
  assert.equal(input.slice, null);
});
test('property-key arrays do not depend on an input-owned slice method', () => {
  const keys = ['profile', 'name'];

  keys.slice = null;
  assert.deepEqual(A.getEach([{ profile: { name: 'Mia' } }], keys), ['Mia']);
});
