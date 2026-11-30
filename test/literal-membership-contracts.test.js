'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');
const esm = Boolean(globalThis[Symbol.for('go-arrays.test.esm')]);
const root =
  process.env.ARRAYS_TEST_ROOT || (esm ? path.resolve(__dirname, '../package') : path.dirname(require.resolve('..')));

// Registry startup needs a fresh global. Load the format under test explicitly,
// and require a completion marker as well as a successful subprocess exit.
function isolated(body) {
  const code = `
    'use strict';
    const assert = require('node:assert/strict');
    const path = require('node:path');
    const { pathToFileURL } = require('node:url');
    const key = Symbol.for('go-arrays.literal.registry.v1');
    async function load(name) {
      const file = path.join(${JSON.stringify(root)}, ${JSON.stringify(esm ? 'esm' : 'src')},
        name + ${JSON.stringify(esm ? '.mjs' : '.js')});
      return ${esm ? '(await import(pathToFileURL(file).href)).default' : 'require(file)'};
    }
    (async () => {
      ${body}
      console.log('registry check completed');
    })().catch(error => { console.error(error); process.exitCode = 1; });
  `;
  const result = spawnSync(process.execPath, ['-e', code], { encoding: 'utf8', timeout: 10_000 });

  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /registry check completed/);
}

test('registry: compatible maps ignore shadowed methods', () =>
  isolated(`
  const registry = new WeakMap();
  const payload = {};
  const existing = Object.freeze({ value: payload });
  registry.set(existing, payload);
  let reads = 0;
  for (const name of ['has', 'get', 'set']) {
    Object.defineProperty(registry, name, { get() { reads++; throw Error('shadow method'); } });
  }
  Object.freeze(registry);
  Object.defineProperty(globalThis, key, { value: registry });
  const literal = await load('literal');
  const find = await load('find');
  const search = await load('search');
  assert.equal(find([payload], existing), payload);
  assert.equal(find([payload], literal(payload)), payload);
  assert.deepEqual(search([undefined], literal(undefined)), { value: undefined, index: 0 });
  assert.equal(globalThis[key], registry);
  assert.equal(reads, 0);
`));

for (const variant of ['proxy', 'revoked-proxy', 'prototype-only']) {
  test(`registry: rejects ${variant} without observing registry properties`, () =>
    isolated(`
    let reads = 0;
    const traps = {
      get() { reads++; throw Error('unexpected get'); },
      getPrototypeOf() { reads++; throw Error('unexpected prototype'); },
      getOwnPropertyDescriptor() { reads++; throw Error('unexpected descriptor'); }
    };
    const pair = Proxy.revocable(new WeakMap(), traps);
    ${variant === 'revoked-proxy' ? 'pair.revoke();' : ''}
    const registry = ${variant === 'prototype-only' ? 'Object.create(WeakMap.prototype)' : 'pair.proxy'};
    Object.defineProperty(globalThis, key, { value: registry });
    await assert.rejects(() => load('literal'), {
      name: 'TypeError', message: 'incompatible go-arrays literal registry'
    });
    assert.equal(reads, 0);
    assert.equal(Object.getOwnPropertyDescriptor(globalThis, key).value, registry);
  `));
}

test('registry: creation locks one non-enumerable own registry binding', () =>
  isolated(`
  assert.equal(Object.getOwnPropertyDescriptor(globalThis, key), undefined);
  const literal = await load('literal');
  const first = literal('first');
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
  assert.equal(descriptor.enumerable, false);
  assert.equal(descriptor.writable, false);
  assert.equal(descriptor.configurable, false);
  const find = await load('find');
  assert.equal(find(['first'], first), 'first');
  assert.equal(Object.getOwnPropertyDescriptor(globalThis, key).value, descriptor.value);
`));

for (const name of ['contains', 'indexOf', 'lastIndexOf']) {
  test(`membership: ${name} leaf is independent of the literal registry`, () =>
    isolated(`
    let reads = 0;
    Object.defineProperty(globalThis, key, {
      get() { reads++; throw Error('direct membership must not access the registry'); }
    });
    const fn = await load(${JSON.stringify(name)});
    const payload = () => { throw Error('function data called'); };
    assert.equal(fn([payload], payload), ${name === 'contains' ? 'true' : '0'});
    assert.equal(reads, 0);
    await assert.rejects(() => load('literal'), {
      name: 'TypeError', message: 'incompatible go-arrays literal registry'
    });
    assert.equal(reads, 0);
    assert.equal(fn([payload], payload), ${name === 'contains' ? 'true' : '0'});
  `));
}

test('literal: wrapper descriptors preserve mutable payloads and one-layer identity', () => {
  const payload = { count: 1 };
  const wrapped = A.literal(payload);

  assert.deepEqual(Object.getOwnPropertyDescriptor(wrapped, 'value'), {
    value: payload,
    writable: false,
    enumerable: true,
    configurable: false
  });
  assert.deepEqual(Object.getOwnPropertyDescriptor(wrapped, '__go_arrays_literal_v1__'), {
    value: true,
    writable: false,
    enumerable: false,
    configurable: false
  });
  assert.deepEqual(Object.keys(wrapped), ['value']);
  payload.count++;
  assert.equal(wrapped.value.count, 2);
  const outer = A.literal(wrapped);

  assert.equal(outer.value, wrapped);
  assert.equal(A.find([wrapped], outer), wrapped);
  assert.equal(A.indexOf([payload, wrapped], wrapped), 1);
});

for (const name of ['contains', 'indexOf', 'lastIndexOf']) {
  const reverse = name === 'lastIndexOf';
  const result = (index) => (name === 'contains' ? index !== -1 : index);

  test(`membership: ${name} observes presence before value and stops at the match`, () => {
    const trace = [];
    const source = new Proxy(
      { 1: 'hit', length: 3 },
      {
        has(target, key) {
          trace.push(`has:${key}`);

          return Reflect.has(target, key);
        },
        get(target, key, receiver) {
          trace.push(`get:${key}`);

          // An absent slot can still supply a Proxy value; it must not be read.
          return key === '0' || key === '2' ? 'hit' : Reflect.get(target, key, receiver);
        }
      }
    );

    assert.equal(A[name](source, 'hit'), result(1));
    assert.deepEqual(trace, ['get:length', `has:${reverse ? 2 : 0}`, 'has:1', 'get:1']);
  });

  test(`membership: ${name} uses its captured length while getters change future positions`, () => {
    let lengthReads = 0;
    const start = reverse ? 2 : 0;
    const source = { length: 3, 1: 'hit' };

    Object.defineProperty(source, 'length', {
      get() {
        lengthReads++;

        return lengthReads === 1 ? 3 : 0;
      }
    });
    Object.defineProperty(source, start, {
      get() {
        delete source[1];
        source[3] = 'hit';
        source[reverse ? 0 : 2] = 'hit';

        return 'miss';
      }
    });
    assert.equal(A[name](source, 'hit'), result(reverse ? 0 : 2));
    assert.equal(lengthReads, 1);
  });

  test(`membership: ${name} does not inspect revoked object or callable targets`, () => {
    for (const target of [{}, () => 'unused']) {
      const pair = Proxy.revocable(target, {});

      pair.revoke();
      assert.equal(A[name]([pair.proxy], pair.proxy), result(0));
      assert.equal(A[name]([{}], pair.proxy), result(-1));
      const wrapped = A.literal(pair.proxy);

      assert.equal(A[name]([wrapped], wrapped), result(0));
      assert.equal(A[name]([pair.proxy], wrapped), result(-1));
    }
  });

  test(`membership: ${name} preserves source errors even when searching for NaN`, () => {
    const error = new Error('source access');
    const source = {
      length: 1,
      get 0() {
        throw error;
      }
    };

    assert.throws(
      () => A[name](source, NaN),
      (failure) => failure === error
    );
  });

  test(`membership: ${name} agrees with the native strict-membership reference`, () => {
    const hole = Symbol('hole');
    const alphabet = [hole, undefined, 0, NaN];
    const starts = [undefined, -Number.MAX_SAFE_INTEGER, -4, -1, -0, 0, 1, 4, Number.MAX_SAFE_INTEGER];
    let cases = 0;

    for (let length = 0; length <= 3; length++) {
      for (let code = 0; code < alphabet.length ** length; code++) {
        let digits = code;
        const source = new Array(length);

        for (let i = 0; i < length; i++) {
          const value = alphabet[digits % alphabet.length];

          digits = Math.floor(digits / alphabet.length);
          if (value !== hole) source[i] = value;
        }

        for (const target of [undefined, 0, NaN, 1, null, false, '0']) {
          for (const from of starts) {
            const native = reverse ? Array.prototype.lastIndexOf : Array.prototype.indexOf;
            // Explicit undefined means the default in go-arrays. Omit the native
            // reverse argument too; lastIndexOf(..., undefined) otherwise starts at 0.
            const expected = from === undefined ? native.call(source, target) : native.call(source, target, from);

            assert.equal(A[name](source, target, from), result(expected), `${name}: ${length}/${code}/${from}`);
            cases++;
          }
        }
      }
    }

    assert.equal(cases, 5355);
  });
}
