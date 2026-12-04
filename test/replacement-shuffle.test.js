'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

test('replace and replaceLast do not recreate a matched position deleted by the replacement callback', () => {
  for (const name of ['replace', 'replaceLast']) {
    const values = [1];

    A[name](values, 1, () => {
      delete values[0];

      return 9;
    });
    assert.equal(values.length, 1);
    assert.equal(0 in values, false, name);
  }
});

test('replaceAll does not recreate a later matched position deleted by an earlier replacement callback', () => {
  const values = [1, 1];

  A.replaceAll(values, 1, (_, index) => {
    if (index === 0) delete values[1];

    return 9;
  });
  assert.equal(values[0], 9);
  assert.equal(values.length, 2);
  assert.equal(1 in values, false);
});

test('replaceAll can still replace a hole intentionally matched by a predicate', () => {
  const values = new Array(1);

  A.replaceAll(values, (value, index) => value === undefined && index === 0, 9);
  assert.deepEqual(values, [9]);
});

test('shuffle does not read an absent source position when moving a value into it', () => {
  const target = ['value', ,];
  let absentReads = 0;
  const proxy = new Proxy(target, {
    get(object, key, receiver) {
      if (key === '1') absentReads++;

      return Reflect.get(object, key, receiver);
    }
  });
  const originalRandom = Math.random;

  Math.random = () => 0;
  try {
    A.shuffle(proxy);
  } finally {
    Math.random = originalRandom;
  }

  assert.equal(absentReads, 0);
  assert.equal(0 in target, false);
  assert.equal(target[1], 'value');
});

test('shuffle does not read an absent destination position when moving a value out of it', () => {
  const target = [, 'value'];
  let absentReads = 0;
  const proxy = new Proxy(target, {
    get(object, key, receiver) {
      if (key === '0') absentReads++;

      return Reflect.get(object, key, receiver);
    }
  });
  const originalRandom = Math.random;

  Math.random = () => 0;
  try {
    A.shuffle(proxy);
  } finally {
    Math.random = originalRandom;
  }

  assert.equal(absentReads, 0);
  assert.equal(target[0], 'value');
  assert.equal(1 in target, false);
});

test('replacement/shuffle regressions use the runtime selected by the test command', () => {
  const selected = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

  assert.equal(A, selected);
});
