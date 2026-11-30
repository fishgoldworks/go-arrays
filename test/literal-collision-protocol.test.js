'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

function separateCopy(run) {
  const root = path.dirname(require.resolve('..'));
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-copy-'));

  try {
    fs.cpSync(path.join(root, 'src'), path.join(temporary, 'src'), { recursive: true });
    fs.copyFileSync(path.join(root, 'index.js'), path.join(temporary, 'index.js'));
    run(require(temporary));
  } finally {
    for (const key of Object.keys(require.cache)) if (key.startsWith(temporary + path.sep)) delete require.cache[key];
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

test('literal interoperates between separate physical package copies', () =>
  separateCopy((B) => {
    const item = [1];

    assert.deepEqual(A.findAll([item, 1], B.literal(item)), [item]);
    assert.deepEqual(B.findAll([item, 1], A.literal(item)), [item]);
    const old = () => {
      throw new Error('old data called');
    };

    const next = () => {
      throw new Error('new data called');
    };

    assert.deepEqual(A.replaceAll([old], B.literal(old), B.literal(next)), [next]);
  }));

test('literal shared recognition does not inspect ordinary or revoked proxy targets', () => {
  let reads = 0;
  const target = new Proxy(
    {},
    {
      get() {
        reads++;
        throw new Error('unexpected get');
      },
      getOwnPropertyDescriptor() {
        reads++;
        throw new Error('unexpected descriptor read');
      }
    }
  );

  assert.equal(A.find([target], target), target);
  const { proxy, revoke } = Proxy.revocable({}, {});

  revoke();
  assert.equal(A.find([proxy], proxy), proxy);
  assert.equal(reads, 0);
});

test('literal interoperable type marker alone does not impersonate a wrapper', () => {
  const fake = { __go_arrays_literal_v1__: true, value: 1 };

  assert.equal(A.find([fake], fake), fake);
  assert.equal(A.find([1], fake), undefined);
});

test('keyBy exposes stable structured duplicate diagnostics without coercing keys', () => {
  const key = {
    toString() {
      throw new Error('stringified');
    },
    valueOf() {
      throw new Error('coerced');
    }
  };
  const items = [, { key }, { key: 'other' }, { key }];

  assert.throws(
    () => A.keyBy(items, (item) => item.key),
    (error) => {
      assert.ok(error instanceof Error);
      assert.equal(error.code, 'GO_ARRAYS_DUPLICATE_KEY');
      assert.equal(error.key, key);
      assert.equal(error.index, 3);
      assert.equal(error.firstIndex, 1);

      return true;
    }
  );
});

test('keyBy duplicate diagnostics preserve special keys and source indexes', () => {
  for (const key of [undefined, null, NaN, Symbol('key')]) {
    assert.throws(
      () => A.keyBy([key, key], (value) => value),
      (error) => {
        assert.equal(error.code, 'GO_ARRAYS_DUPLICATE_KEY');
        assert.ok(Object.is(error.key, key));
        assert.equal(error.firstIndex, 0);
        assert.equal(error.index, 1);

        return true;
      }
    );
  }

  assert.deepEqual([...A.keyBy([1, 1], (x) => x, { duplicates: 'first' })], [[1, 1]]);
  assert.deepEqual([...A.keyBy([1, 1], (x) => x, { duplicates: 'last' })], [[1, 1]]);
});
