'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');
const root = process.env.ARRAYS_TEST_ROOT || path.dirname(require.resolve('..'));

for (const format of ['cjs', 'esm']) {
  for (const variant of ['accessor', 'object', 'map', 'null', 'valid-weakmap']) {
    test(`literal registry: ${format} startup handles ${variant} without executing foreign accessors`, () => {
      const load =
        format === 'esm'
          ? `(await import(${JSON.stringify(pathToFileURL(path.join(root, 'index.mjs')).href)})).default`
          : `require(${JSON.stringify(path.join(root, 'index.js'))})`;
      const value = { object: '{}', map: 'new Map()', null: 'null', 'valid-weakmap': 'new WeakMap()' }[variant];
      const descriptor =
        variant === 'accessor' ? `{ get() { reads++; throw new Error('getter invoked'); } }` : `{ value: ${value} }`;
      const code = `
        const assert = require('node:assert/strict');
        (async () => {
          let reads = 0;
          Object.defineProperty(globalThis, Symbol.for('go-arrays.literal.registry.v1'), ${descriptor});
          let loaded, failure;
          try { loaded = ${load}; } catch (e) { failure = e; }
          assert.equal(reads, 0);
          ${
            variant === 'valid-weakmap'
              ? `
            assert.equal(failure, undefined);
            const value = [1];
            assert.deepEqual(loaded.findAll([value], loaded.literal(value)), [value]);
          `
              : `
            assert.ok(failure instanceof TypeError);
            assert.match(failure.message, /incompatible go-arrays literal registry/);
          `
          }
        })().catch(e => { console.error(e); process.exitCode = 1; });
      `;
      const result = spawnSync(process.execPath, ['-e', code], { encoding: 'utf8', timeout: 10_000 });

      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stderr || result.stdout);
    });
  }
}

test('literal identity: copying, proxying or inheriting a wrapper does not forge membership', () => {
  const value = {},
    wrapper = A.literal(value);
  const clone = { ...wrapper },
    inherited = Object.create(wrapper),
    proxy = new Proxy(wrapper, {});

  for (const candidate of [clone, inherited, proxy]) {
    assert.equal(A.find([value], candidate), undefined);
    assert.equal(A.find([candidate], candidate), candidate);
  }

  assert.equal(A.find([value], wrapper), value);
});
test('literal identity: revoked value proxies are usable data without inspection', () => {
  const { proxy, revoke } = Proxy.revocable({}, {});

  revoke();
  const wrapper = A.literal(proxy);

  assert.equal(A.find([proxy], wrapper), proxy);
  assert.equal(A.replace([proxy], wrapper, wrapper)[0], proxy);
});
test('literal identity: structured cloning is not a wrapper transport protocol', () => {
  const wrapper = A.literal(1),
    clone = structuredClone(wrapper);

  assert.equal(A.find([1], clone), undefined);
  assert.equal(A.find([clone], clone), clone);
});
test('literal identity: multiple wrappers around the same value share matching semantics only', () => {
  const value = [],
    a = A.literal(value),
    b = A.literal(value);

  assert.notEqual(a, b);
  assert.equal(a.value, b.value);
  assert.equal(A.contains([a], b), false);
  assert.deepEqual(A.findAll([value], a), A.findAll([value], b));
});
