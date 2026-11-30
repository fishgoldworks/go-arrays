'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const root = process.env.ARRAYS_TEST_ROOT || path.dirname(require.resolve('..'));
const esmRoot = fs.existsSync(path.join(root, 'esm')) ? root : path.join(root, 'package');

for (const format of ['cjs', 'esm']) {
  for (const entry of ['root', 'leaf']) {
    for (const [name, flag] of [
      ['hasIndices', 'd'],
      ['dotAll', 's'],
      ['unicodeSets', 'v']
    ]) {
      test('fresh ' + format + ' ' + entry + ' preserves regex distinctions without ' + name, () => {
        const code = `
          const assert = require('node:assert/strict');
          const { pathToFileURL } = require('node:url');
          const path = require('node:path');
          const name = ${JSON.stringify(name)}, flag = ${JSON.stringify(flag)};
          const withFlag = new RegExp('x', flag), without = /x/;
          delete RegExp.prototype[name];
          (async () => {
            const file = path.join(${JSON.stringify(format === 'esm' ? esmRoot : root)}, ${JSON.stringify(format === 'cjs' ? (entry === 'root' ? 'index.js' : 'src/unique.js') : entry === 'root' ? 'index.mjs' : 'esm/unique.mjs')});
            const exported = ${format === 'cjs' ? 'require(file)' : '(await import(pathToFileURL(file).href)).default'};
            const unique = ${entry === 'root' ? 'exported.unique' : 'exported'};
            assert.equal(unique([withFlag, without]).length, 2);
            assert.equal(unique([withFlag, withFlag]).length, 1);
            assert.equal(unique([{ id: 1 }, { id: 1 }]).length, 1);
          })().catch(error => { console.error(error); process.exitCode = 1; });
        `;
        const result = spawnSync(process.execPath, ['-e', code], { encoding: 'utf8', timeout: 10000 });

        assert.equal(result.status, 0, result.stdout + result.stderr);
      });
    }
  }
}

for (const format of ['cjs', 'esm']) {
  for (const host of ['native', 'self', 'global']) {
    test('fresh ' + format + ' imports with ' + host + ' host and unrelated optional constructors absent', () => {
      const code = `
        const assert = require('node:assert/strict');
        const { pathToFileURL } = require('node:url');
        const path = require('node:path');
        const host = globalThis;
        const retained = new Uint8Array([3, 1]);
        const tagged = { 0: 8, length: 1, get [Symbol.toStringTag]() { throw Error('tag read'); } };
        for (const name of ['BigInt','BigInt64Array','BigUint64Array','Uint8Array','ArrayBuffer','SharedArrayBuffer']) host[name] = undefined;
        ${host === 'self' ? 'host.self = host; host.globalThis = undefined; host.global = undefined;' : host === 'global' ? 'host.globalThis = undefined;' : ''}
        (async () => {
          const file = path.join(${JSON.stringify(root)}, ${JSON.stringify(format === 'cjs' ? 'index.js' : 'index.mjs')});
          const A = ${format === 'cjs' ? 'require(file)' : '(await import(pathToFileURL(file).href)).default'};
          assert.deepEqual(A.toArray(retained), [3, 1]);
          assert.deepEqual(A.toArray(tagged), [8]);
          assert.deepEqual(A.orderBy(retained, [{ select: x => x }]), [1, 3]);
          const item = []; assert.equal(A.find([item], A.literal(item)), item);
          assert.equal(A.unique([/x/g, /x/g]).length, 1);
        })().catch(error => { console.error(error); process.exitCode = 1; });
      `;
      const result = spawnSync(process.execPath, ['-e', code], { encoding: 'utf8', timeout: 10000 });

      assert.equal(result.status, 0, result.stdout + result.stderr);
    });
  }
}

for (const format of ['cjs', 'esm']) {
  for (const mode of ['captured', 'unsupported', 'combined', 'constructor error']) {
    test('fresh ' + format + ' RegExp capability control: ' + mode, () => {
      const code = `
        const assert = require('node:assert/strict');
        const { pathToFileURL } = require('node:url');
        const vm = require('node:vm');
        const NativeRegExp = RegExp;
        const flagged = new RegExp('x', 'dsv'), plain = /x/;
        const foreign = vm.runInNewContext('/x/');
        const tagged = /x/;
        Object.defineProperty(tagged, Symbol.toStringTag, { get() { throw Error('tag read'); } });
        const mode = ${JSON.stringify(mode)};
        if (mode !== 'captured') {
          for (const name of ['hasIndices','dotAll','unicodeSets']) delete RegExp.prototype[name];
          if (mode === 'unsupported' || mode === 'constructor error') {
            global.RegExp = new Proxy(NativeRegExp, { construct(target, args) {
              if (mode === 'constructor error') throw new TypeError('constructor unavailable');
              if (/[dsv]/.test(args[1] || '')) throw new SyntaxError('unsupported flag');
              return Reflect.construct(target, args);
            } });
          } else { global.globalThis = undefined; }
        }
        (async () => {
          const file = ${JSON.stringify(path.join(format === 'esm' ? esmRoot : root, format === 'esm' ? 'index.mjs' : 'index.js'))};
          let A;
          try { A = ${format === 'cjs' ? 'require(file)' : '(await import(pathToFileURL(file).href)).default'}; }
          catch (error) { if (mode === 'constructor error') { assert.equal(error.message, 'constructor unavailable'); return; } throw error; }
          assert.notEqual(mode, 'constructor error', 'unexpected constructor failures must propagate');
          if (mode === 'captured') {
            for (const name of ['hasIndices','dotAll','unicodeSets']) delete NativeRegExp.prototype[name];
            assert.equal(A.unique([flagged, plain]).length, 2);
            assert.equal(A.unique([new NativeRegExp('x','dsv'), flagged]).length, 1);
          } else if (mode === 'unsupported') {
            assert.equal(A.unique([/x/g, /x/g]).length, 1);
            assert.equal(A.unique([/x/g, plain]).length, 2);
          } else {
            assert.equal(A.unique([flagged, plain, tagged]).length, 3);
            assert.equal(A.unique([plain, plain]).length, 1);
          }
          assert.equal(A.unique([foreign, foreign, plain]).length, 2);
          assert.equal(A.unique([tagged, tagged]).length, 1);
          assert.deepEqual(A.toArray({0: 1, length: 1}), [1]);
        })().catch(error => { console.error(error); process.exitCode = 1; });
      `;
      const result = spawnSync(process.execPath, ['-e', code], { encoding: 'utf8', timeout: 10000 });

      assert.equal(result.status, 0, result.stdout + result.stderr);
    });
  }
}
