'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

function absentTrapSource() {
  return new Proxy(
    { 1: 'hit', length: 2 },
    {
      has(target, key) {
        return Reflect.has(target, key);
      },
      get(target, key, receiver) {
        if (key === '0') throw new Error('absent position must not be read');

        return Reflect.get(target, key, receiver);
      }
    }
  );
}

test('matching/equality: literal searches skip absent proxy positions without reading them', () => {
  assert.doesNotThrow(() => assert.equal(A.find(absentTrapSource(), 'hit'), 'hit'));
  assert.doesNotThrow(() => assert.equal(A.findIndex(absentTrapSource(), 'hit'), 1));
  assert.doesNotThrow(() => assert.deepEqual(A.search(absentTrapSource(), 'hit'), { value: 'hit', index: 1 }));
  assert.doesNotThrow(() => assert.equal(A.count(absentTrapSource(), 'hit'), 1));
  assert.doesNotThrow(() => assert.deepEqual(A.findAll(absentTrapSource(), ['hit']), ['hit']));
  assert.doesNotThrow(() => assert.deepEqual(A.findAllIndexes(absentTrapSource(), ['hit']), [1]));
  assert.doesNotThrow(() => assert.deepEqual(A.searchAll(absentTrapSource(), ['hit']), [{ value: 'hit', index: 1 }]));
});

test('matching/equality: predicate searches retain observable reads for absent proxy positions', () => {
  const source = new Proxy(
    { length: 1 },
    {
      has() {
        return false;
      },
      get(target, key, receiver) {
        if (key === '0') {
          return 'proxy-value';
        }

        return Reflect.get(target, key, receiver);
      }
    }
  );
  const predicate = (value, index) => index === 0 && value === 'proxy-value';

  assert.equal(A.findIndex(source, predicate), 0);
  assert.equal(A.count(source, predicate), 1);
  assert.deepEqual(A.findAllIndexes(source, [predicate]), [0]);
});

test('matching/equality: RegExp equality uses intrinsic source and flags rather than shadowing properties', () => {
  const left = /left/gi;
  const right = /right/gi;

  for (const value of [left, right]) {
    Object.defineProperty(value, 'source', { value: 'spoof', configurable: true });
    Object.defineProperty(value, 'flags', { value: 'gi', configurable: true });
  }

  assert.deepEqual(A.unique([left, right]), [left, right]);

  const sameA = /same/gim;
  const sameB = /same/gim;

  Object.defineProperty(sameA, 'source', {
    configurable: true,
    get() {
      return assert.fail('shadow source getter must not be read');
    }
  });
  Object.defineProperty(sameA, 'flags', {
    configurable: true,
    get() {
      return assert.fail('shadow flags getter must not be read');
    }
  });
  assert.deepEqual(A.unique([sameA, sameB]), [sameA]);
});
