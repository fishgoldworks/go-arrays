'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

test('copy/pick: copy returns an ordinary array even with non-array species', () => {
  class Source extends Array {
    static get [Symbol.species]() {
      return Object;
    }
  }
  const source = new Source(1, 2, 3);
  const copy = A.copy(source, 1);

  assert.ok(Array.isArray(copy));
  assert.equal(Object.getPrototypeOf(copy), Array.prototype);
  assert.deepEqual(copy, [2, 3]);
});
test('copy/pick: copy never invokes caller constructor or species accessors', () => {
  class Source extends Array {
    static get [Symbol.species]() {
      return assert.fail('species read');
    }
  }
  assert.deepEqual(A.copy(new Source(1, 2, 3)), [1, 2, 3]);
  const array = [1, 2];

  Object.defineProperty(array, 'constructor', {
    get() {
      return assert.fail('constructor read');
    }
  });
  assert.deepEqual(A.copy(array), [1, 2]);
});
test('copy/pick: copy validates and captures length only once', () => {
  let reads = 0;
  const source = {
    0: 'a',
    1: 'b',
    get length() {
      return ++reads === 1 ? 2 : 0;
    }
  };

  assert.deepEqual(A.copy(source), ['a', 'b']);
  assert.equal(reads, 1);
});
test('copy/pick: copy does not consult a length getter twice even on an empty range', () => {
  let reads = 0;
  const source = {
    get length() {
      if (++reads > 1) throw Error('second read');

      return 2;
    }
  };

  assert.deepEqual(A.copy(source, 2, 1), []);
  assert.equal(reads, 1);
});
for (const [start, end, expected] of [
  [0, undefined, ['a', 'b', 'c']],
  [-2, undefined, ['b', 'c']],
  [-8, -1, ['a', 'b']],
  [2, 1, []],
  [99, 100, []],
  [undefined, 0, []]
]) {
  test(`copy/pick: copy uses normalized snapshot bounds ${start},${end}`, () => {
    let reads = 0;
    const source = {
      0: 'a',
      1: 'b',
      2: 'c',
      get length() {
        reads++;

        return 3;
      }
    };

    assert.deepEqual(A.copy(source, start, end), expected);
    assert.equal(reads, 1);
  });
}

test('copy/pick: copy keeps holes but materializes inherited selected values', () => {
  const inherited = { 2: 'inherited' };
  const source = Object.assign(Object.create(inherited), { length: 5, 1: undefined, 3: 'own' });
  const result = A.copy(source, 1, 5);

  assert.deepEqual(result, [undefined, 'inherited', 'own', ,]);
  assert.ok(Object.hasOwn(result, 1));
  assert.equal(3 in result, false);
});
test('copy/pick: copy reads only the selected positions once in source order', () => {
  const trace = [];
  const source = new Proxy(
    { length: 4, 1: 'a', 3: 'b' },
    {
      get(t, k, r) {
        trace.push(`get:${String(k)}`);

        return Reflect.get(t, k, r);
      },
      has(t, k) {
        trace.push(`has:${String(k)}`);

        return Reflect.has(t, k);
      }
    }
  );

  assert.deepEqual(A.copy(source, 1), ['a', , 'b']);
  assert.deepEqual(trace, ['get:length', 'has:1', 'get:1', 'has:2', 'has:3', 'get:3']);
});
test('copy/pick: copy captures bounds but observes later source value changes', () => {
  const source = [0, 1, 2];

  Object.defineProperty(source, 0, {
    get() {
      source[1] = 9;
      delete source[2];
      source.push(3);

      return 8;
    }
  });
  assert.deepEqual(A.copy(source), [8, 9, ,]);
});
test('copy/pick: copy preserves object references without copying their properties', () => {
  const value = {
    get noRead() {
      return assert.fail('element should not be inspected');
    }
  };
  const result = A.copy([value]);

  assert.equal(result[0], value);
});
test('copy/pick: copy returns local ordinary arrays for cross-realm arrays', () => {
  const source = vm.runInNewContext('[1,,3]');
  const result = A.copy(source);

  assert.equal(Object.getPrototypeOf(result), Array.prototype);
  assert.deepEqual(result, [1, , 3]);
});
test('copy/pick: copy errors propagate without reading excluded positions', () => {
  const error = Error('get');
  const source = {
    length: 2,
    get 0() {
      throw error;
    },
    1: 'safe'
  };

  assert.deepEqual(A.copy(source, 1), ['safe']);
  assert.throws(
    () => A.copy(source),
    (e) => e === error
  );
});
test('copy/pick: copy supports frozen arrays, strings and typed arrays', () => {
  assert.deepEqual(A.copy(Object.freeze([1, 2]), -1), [2]);
  assert.deepEqual(A.copy('abc', 1), ['b', 'c']);
  assert.deepEqual(A.copy(new Uint8Array([1, 2]), 1), [2]);
});
test('copy/pick: copy defines own result slots instead of invoking inherited setters', () => {
  const before = Object.getOwnPropertyDescriptor(Array.prototype, '0');
  let result,
    setterCalls = 0;

  try {
    Object.defineProperty(Array.prototype, '0', {
      configurable: true,
      get() {
        return 'inherited';
      },
      set() {
        setterCalls++;
      }
    });
    result = A.copy({ 0: 'own', length: 1 });
  } finally {
    if (before) Object.defineProperty(Array.prototype, '0', before);
    else delete Array.prototype[0];
  }

  assert.deepEqual(result, ['own']);
  assert.equal(setterCalls, 0);
  assert.ok(Object.hasOwn(result, 0));
});

test('copy/pick: pick stops at the initial request count when source getters append requests', () => {
  const indexes = [0];
  let reads = 0;
  const source = {
    length: 1,
    get 0() {
      if (++reads > 8) assert.fail('unbounded live request traversal');
      indexes.push(0);

      return 'a';
    }
  };

  assert.deepEqual(A.pick(source, indexes), ['a']);
  assert.equal(reads, 1);
  assert.deepEqual(indexes, [0, 0]);
});
test('copy/pick: pick captures request length once through an array proxy', () => {
  let reads = 0;
  const indexes = new Proxy([1, 0], {
    get(t, k, r) {
      if (k === 'length' && ++reads > 1) throw Error('length read twice');

      return Reflect.get(t, k, r);
    }
  });

  assert.deepEqual(A.pick(['a', 'b'], indexes), ['b', 'a']);
  assert.equal(reads, 1);
});
test('copy/pick: pick ignores requests appended by an index getter', () => {
  const indexes = [0];

  Object.defineProperty(indexes, 0, {
    get() {
      indexes.push(0);

      return -1;
    }
  });
  assert.deepEqual(A.pick(['a', 'b'], indexes), ['b']);
  assert.equal(indexes.length, 2);
});
test('copy/pick: pick still observes changes to requests inside the initial range', () => {
  const indexes = [0, 0];
  const source = {
    length: 2,
    get 0() {
      indexes[1] = 1;

      return 'a';
    },
    1: 'b'
  };

  assert.deepEqual(A.pick(source, indexes), ['a', 'b']);
});
test('copy/pick: pick rejects deleted captured requests and preserves error identity', () => {
  const indexes = [0, 1];
  const source = {
    length: 2,
    get 0() {
      indexes.length = 1;

      return 'a';
    },
    1: 'b'
  };

  assert.throws(() => A.pick(source, indexes), TypeError);
  const error = Error('request');
  const throwing = [0];

  Object.defineProperty(throwing, 0, {
    get() {
      throw error;
    }
  });
  assert.throws(
    () => A.pick([1], throwing),
    (e) => e === error
  );
});
