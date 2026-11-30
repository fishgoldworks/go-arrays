'use strict';

// Browser-like module evaluation, not a claim of testing real browsers/bundlers.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../package'));

async function main() {
  assert.equal(typeof vm.SourceTextModule, 'function', 'Run with --experimental-vm-modules');
  const context = vm.createContext({});
  const cache = new Map();

  function moduleFor(file) {
    if (!cache.has(file)) {
      cache.set(file, new vm.SourceTextModule(fs.readFileSync(file, 'utf8'), { context, identifier: file }));
    }

    return cache.get(file);
  }

  const entry = moduleFor(path.join(root, 'index.mjs'));

  await entry.link((specifier, referencing) => {
    assert.ok(specifier.startsWith('.') && specifier.endsWith('.mjs'), `Non-relative ESM dependency: ${specifier}`);

    return moduleFor(path.resolve(path.dirname(referencing.identifier), specifier));
  });
  await entry.evaluate();
  context.library = entry.namespace.default;
  const result = vm.runInContext(
    `({
    exports: Object.keys(library).length,
    absentNodeGlobals: typeof require === 'undefined' && typeof process === 'undefined' && typeof Buffer === 'undefined',
    sorted: JSON.stringify(library.orderBy([3, 1, 2], [{ select: x => x }])),
    grouped: library.groupBy({ 0: 'x', 1: 'x', length: 2 }, x => x).get('x').length,
    included: JSON.stringify(library.includeBy([1, 1, 2], new Set([1]), x => x)),
    literal: (() => { const x = [1]; return library.find([x], library.literal(x)) === x; })()
  })`,
    context
  );

  assert.equal(result.exports, 60);
  assert.equal(result.absentNodeGlobals, true);
  assert.equal(result.sorted, '[1,2,3]');
  assert.equal(result.grouped, 2);
  assert.equal(result.included, '[1,1]');
  assert.equal(result.literal, true);
  console.log(`Evaluated ${cache.size} native ESM modules in an isolated JS context without require/process/Buffer.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
