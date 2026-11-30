'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { generatePackage: generate, packageRoot } = require('./package-layout');

if (process.argv.length > 2) throw new Error('Usage: node scripts/test-artifacts.js');
const outputs = generate();

function visit(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);

    if (entry.isDirectory()) visit(file);
    else
      assert.ok(
        outputs.has(path.relative(packageRoot, file).replaceAll(path.sep, '/')),
        `Stale generated file: ${file}`
      );
  }
}

visit(packageRoot);
for (const [relative, source] of outputs) {
  const file = path.join(packageRoot, relative);

  assert.equal(fs.readFileSync(file, 'utf8'), source, `ESM output is stale: ${relative}; run npm run build`);
}

console.log(`Verified ${outputs.size} consumer package files.`);
