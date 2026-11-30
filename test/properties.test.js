'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

function random(seed) {
  let state = seed >>> 0;

  return (limit) => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;

    return (state >>> 0) % limit;
  };
}

const pool = [undefined, null, false, true, 0, -0, 1, 2, '1', NaN, { id: 1 }, { id: 1 }, [1], () => 1, Symbol('x')];
const make = (rnd) => Array.from({ length: rnd(25) }, () => pool[rnd(pool.length)]);
const strictCount = (array, value) => array.reduce((n, item) => n + Number(item === value), 0);

function unionReference(arrays) {
  const output = [];

  for (const array of arrays)
    for (const value of array) {
      if (output.indexOf(value) < 0 || strictCount(output, value) < strictCount(array, value)) output.push(value);
    }

  return output;
}

function intersectionReference(arrays) {
  if (!arrays.length) {
    return [];
  }

  const remaining = arrays.slice(1).map((a) => a.slice());

  return arrays[0].filter((value) => {
    const positions = remaining.map((a) => a.indexOf(value));

    if (positions.some((index) => index < 0)) {
      return false;
    }

    remaining.forEach((a, index) => a.splice(positions[index], 1));

    return true;
  });
}

function differenceReference(arrays) {
  if (!arrays.length) {
    return [];
  }

  const output = arrays[0].slice();

  for (const array of arrays.slice(1))
    for (const value of array) {
      const index = output.indexOf(value);

      if (index >= 0) output.splice(index, 1);
    }

  return output;
}

for (const [name, reference, seed] of [
  ['union', unionReference, 811],
  ['intersect', intersectionReference, 977],
  ['diff', differenceReference, 1021]
])
  test(`${name}: 500 seeded cases agree with independent scan-based reference`, () => {
    const rnd = random(seed);

    for (let n = 0; n < 500; n++) {
      const inputs = Array.from({ length: rnd(5) }, () => make(rnd));

      assert.deepEqual(A[name](...inputs), reference(inputs), `case ${n}`);
    }
  });
test('search and range helpers: 500 seeded cases agree with native strict searches and slices', () => {
  const rnd = random(2111);

  for (let n = 0; n < 500; n++) {
    const input = make(rnd);
    const value = pool[rnd(pool.length)];
    const start = rnd(100) - 50;
    const end = rnd(100) - 50;

    assert.equal(A.indexOf(input, value, start), input.indexOf(value, start));
    assert.equal(A.lastIndexOf(input, value, start), input.lastIndexOf(value, start));
    assert.deepEqual(A.copy(input, start, end), input.slice(start, end));
    assert.deepEqual(A.fill(input.slice(), 9, start, end), input.slice().fill(9, start, end));
  }
});
test('removeAt and retainAll: 500 seeded cases preserve exact surviving positions', () => {
  const rnd = random(3121);

  for (let n = 0; n < 500; n++) {
    const input = Array.from({ length: rnd(30) }, (_, i) => i);
    const positions = Array.from({ length: rnd(20) }, () => rnd(100) - 50);
    const normalized = positions.map((i) => (i < 0 ? input.length + i : i));

    assert.deepEqual(
      A.removeAt(input.slice(), positions),
      input.filter((_, i) => !normalized.includes(i))
    );
    const divisor = rnd(4) + 1;

    assert.deepEqual(
      A.retainAll(input.slice(), (n) => n % divisor === 0),
      input.filter((n) => n % divisor === 0)
    );
  }
});

test('groupBy: 500 seeded sparse cases agree with filter-based grouping', () => {
  const rnd = random(4177);

  for (let n = 0; n < 500; n++) {
    const items = Array.from({ length: rnd(30) }, (_, i) => ({ id: i, key: rnd(5) }));

    for (let i = 0; i < items.length; i++) if (!rnd(5)) delete items[i];
    const keys = [...new Set(items.filter(() => true).map((item) => item.key))];
    const expected = new Map(keys.map((key) => [key, items.filter((item) => item.key === key)]));

    assert.deepEqual(
      A.groupBy(items, (item) => item.key),
      expected,
      `case ${n}`
    );
  }
});
test('membership filters: 500 seeded sparse cases partition by key without losing duplicates', () => {
  const rnd = random(5219);

  for (let n = 0; n < 500; n++) {
    const items = make(rnd);

    for (let i = 0; i < items.length; i++) if (!rnd(5)) delete items[i];
    const keys = make(rnd);
    const included = items.filter((value) => keys.includes(value));
    const excluded = items.filter((value) => !keys.includes(value));

    assert.deepEqual(
      A.includeBy(items, keys, (value) => value),
      included,
      `case ${n}`
    );
    assert.deepEqual(
      A.excludeBy(items, keys, (value) => value),
      excluded,
      `case ${n}`
    );
    assert.equal(included.length + excluded.length, items.filter(() => true).length);
  }
});
test('orderBy: 500 seeded cases agree with independent compound numeric sorting', () => {
  const rnd = random(6257);

  for (let n = 0; n < 500; n++) {
    const items = Array.from({ length: rnd(40) }, (_, id) => ({ id, priority: rnd(4), age: rnd(8) }));

    for (let i = 0; i < items.length; i++) if (!rnd(6)) delete items[i];
    const expected = items.filter(() => true).sort((a, b) => b.priority - a.priority || a.age - b.age || a.id - b.id);

    assert.deepEqual(
      A.orderBy(items, [{ select: (item) => item.priority, order: 'desc' }, { select: (item) => item.age }]),
      expected,
      `case ${n}`
    );
  }
});
