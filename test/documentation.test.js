'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');
const root = path.dirname(require.resolve('..'));
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
const reference = fs.readFileSync(path.join(root, 'docs/API.md'), 'utf8');
const cases = [...reference.matchAll(/\x60\x60\x60javascript\n([\s\S]*?)\x60\x60\x60/g)].flatMap(([, block]) => {
  const localNames = [...block.matchAll(/\b(?:const|let) (\w+)\s*=/g)]
    .map((match) => match[1])
    .filter((name) => name !== 'A');

  return [...block.matchAll(/^((?:A\.|\[\.\.\.A\.)[^\n]+); +\/\/ => (.+)$/gm)].filter(
    (match) => !localNames.some((name) => new RegExp('\\b' + name + '\\b').test(match[1] + ' ' + match[2]))
  );
});

test('full reference and linked summary cover every public function', () => {
  for (const name of Object.keys(A)) {
    assert.ok(reference.includes('### `' + name + '('), 'Missing API entry: ' + name);
    assert.ok(readme.includes('](' + 'docs/API.md#' + name.toLowerCase()), 'Missing summary link: ' + name);
  }

  assert.ok(cases.length > 0, 'Stateless result examples remain executable without dependencies');
});
for (const [, expression, expected] of cases) {
  test('API example: ' + expression, () => {
    if (expected.startsWith('throws ')) {
      assert.throws(
        () => Function('A', 'return (' + expression + ');')(A),
        (error) => error.name === expected.slice(7)
      );

      return;
    }

    const actual = Function('A', '"use strict"; return (' + expression + ');')(A);
    const value = Function('"use strict"; return (' + expected + ');')();

    assert.deepEqual(actual, value);
  });
}

test('consumer documents match package metadata and local Contents', () => {
  const metadata = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

  assert.ok(readme.includes('[' + metadata.version + '](CHANGELOG.md)'));
  assert.ok(reference.includes('**' + metadata.version + '**'));
  for (const doc of [readme, reference]) {
    const contents = /^## Contents\n([\s\S]*?)(?=^## )/m.exec(doc)[1];

    for (const [, link] of contents.matchAll(/\]\(([^)]+)\)/g)) assert.ok(link.startsWith('#'));
  }
});
