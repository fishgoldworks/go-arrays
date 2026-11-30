'use strict';

const fs = require('node:fs');
const path = require('node:path');
const metadata = require('../package.json');
const root = path.resolve(__dirname, '..');
const packageRoot = path.join(root, 'package');
const consumerEngines = { node: '>=8.0.0' };
const consumerFiles = [
  'index.js',
  'index.d.ts',
  'index.d.mts',
  'README.md',
  'docs/API.md',
  'CHANGELOG.md',
  'MIGRATION.md',
  'LICENSE.md'
];

function names() {
  require('./generate-esm').validateInputs(root);

  return Object.keys(require('../index.js'));
}

function consumerManifest() {
  const manifest = {};

  for (const field of [
    'name',
    'version',
    'description',
    'author',
    'email',
    'license',
    'keywords',
    'homepage',
    'repository',
    'bugs',
    'dependencies'
  ]) {
    if (metadata[field] !== undefined) manifest[field] = metadata[field];
  }

  Object.assign(manifest, {
    engines: consumerEngines,
    type: 'commonjs',
    main: './index.js',
    module: './index.mjs',
    types: './index.d.ts'
  });
  const entry = (cjs, esm, types, esmTypes) => [
    { import: { types: esmTypes, default: esm }, require: { types, default: cjs }, default: cjs },
    cjs
  ];

  manifest.exports = {
    '.': entry('./index.js', './index.mjs', './index.d.ts', './index.d.mts'),
    './package.json': './package.json',
    './index.js': [{ types: './index.d.ts', default: './index.js' }, './index.js']
  };
  // The trailing CommonJS string supports Node 13.0 before conditional exports.
  // Explicit entries work with Node 12's original conditional exports support.
  for (const name of names())
    for (const suffix of [name, name + '.js', 'src/' + name, 'src/' + name + '.js']) {
      manifest.exports['./' + suffix] = entry(
        './src/' + name + '.js',
        './esm/' + name + '.mjs',
        './src/' + name + '.d.ts',
        './esm/' + name + '.d.mts'
      );
    }

  manifest.files = [
    '*.js',
    'index.mjs',
    '*.d.ts',
    'index.d.mts',
    'src/',
    'esm/',
    'docs/API.md',
    'CHANGELOG.md',
    'MIGRATION.md',
    'LICENSE.md'
  ];
  manifest.unpkg = manifest.jsdelivr = './dist/go-arrays.min.js';
  manifest.files.push('dist/');
  for (const file of ['go-arrays.js', 'go-arrays.js.map', 'go-arrays.min.js', 'go-arrays.min.js.map'])
    manifest.exports['./dist/' + file] = './dist/' + file;
  // Order only manifest fields; nested conditions and fallback arrays retain their precedence.
  for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    if (manifest[field])
      manifest[field] = Object.fromEntries(Object.entries(manifest[field]).sort(([a], [b]) => a.localeCompare(b)));
  }

  const fields = [
    'name',
    'version',
    'description',
    'license',
    'author',
    'contributors',
    'email',
    'keywords',
    'homepage',
    'repository',
    'bugs',
    'funding',
    'type',
    'engines',
    'main',
    'module',
    'browser',
    'types',
    'typesVersions',
    'exports',
    'imports',
    'bin',
    'unpkg',
    'jsdelivr',
    'files',
    'sideEffects',
    'publishConfig',
    'dependencies',
    'optionalDependencies',
    'peerDependencies',
    'peerDependenciesMeta'
  ];

  return Object.fromEntries(
    fields.filter((field) => manifest[field] !== undefined).map((field) => [field, manifest[field]])
  );
}

function generatePackage() {
  const outputs = require('./generate-esm')(root);

  for (const file of consumerFiles) outputs.set(file, fs.readFileSync(path.join(root, file), 'utf8'));
  function visit(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        if (!['temp', '.tmp'].includes(entry.name)) visit(file);
      } else if (/\.(js|d\.ts)$/.test(entry.name))
        outputs.set(path.relative(root, file).replaceAll(path.sep, '/'), fs.readFileSync(file, 'utf8'));
    }
  }

  visit(path.join(root, 'src'));
  for (const name of names()) {
    outputs.set(name + '.js', "'use strict';\nmodule.exports = require('./src/" + name + "');\n");
    outputs.set(name + '.d.ts', "import fn = require('./src/" + name + "');\nexport = fn;\n");
  }

  outputs.set('package.json', JSON.stringify(consumerManifest(), null, 2) + '\n');
  for (const [file, content] of require('./build-browser.cjs').generateBrowserBundles(root)) outputs.set(file, content);

  return outputs;
}

module.exports = { consumerEngines, root, packageRoot, consumerFiles, names, consumerManifest, generatePackage };
