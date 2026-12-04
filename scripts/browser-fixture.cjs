'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const filenames = ['go-arrays.js', 'go-arrays.min.js'];

function readBrowserFixture(directory) {
  const metadata = JSON.parse(fs.readFileSync(path.join(directory, 'package.json'), 'utf8'));
  const cdnPrefix = 'https://cdn.jsdelivr.net/npm/' + metadata.name + '@' + metadata.version + '/';
  const readme = fs.readFileSync(path.join(directory, 'README.md'), 'utf8');

  for (const [label, filename] of [
    ['Readable bundle', filenames[0]],
    ['Minified bundle', filenames[1]]
  ]) {
    assert.ok(
      readme.includes('[' + label + '](' + cdnPrefix + 'dist/' + filename + ')'),
      'README download must use the candidate version: ' + label
    );
  }

  const example = /<!-- browser-example -->\s*(?:<!-- prettier-ignore -->\s*)?`{3}html\r?\n([\s\S]*?)`{3}/.exec(readme);

  assert.ok(example, 'Packaged README must contain the executable script-tag example');
  const sources = [...example[1].matchAll(/<script\s+src="([^"]+)"\s*>/g)].map((match) => match[1]);

  assert.deepEqual(sources, [cdnPrefix + 'dist/' + filenames[1]], 'README example must load this candidate');
  const scripts = new Map(
    filenames.map((name) => ['/dist/' + name, fs.readFileSync(path.join(directory, 'dist', name))])
  );

  return { cdnPrefix, example: example[1], scripts };
}

module.exports = { readBrowserFixture };
