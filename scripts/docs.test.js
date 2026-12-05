'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const render = require('./docs.js');
const q = String.fromCharCode(96),
  fence = q.repeat(3);
const reference =
  '# Fixture API\n\n## Contents\n\n{{TOC}}\n\n## Examples\n\n### `example(value)`\n\nReturns a value.\n\n**Parameters**\n\n| Parameter | Type | Description |\n| --- | --- | --- |\n| ' +
  q +
  'value' +
  q +
  ' | ' +
  q +
  'number' +
  q +
  ' | Value. |\n\n**Returns:** ' +
  q +
  'number' +
  q +
  ' — The value.\n\n**Examples**\n\n' +
  fence +
  'javascript\nexample(1); // => 1\n' +
  fence +
  '\n';

test('both documents are generated and checked without writes, including cross-document anchors', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-docs-test-'));

  try {
    fs.mkdirSync(path.join(root, 'scripts/lib'), { recursive: true });
    for (const name of ['docs.js', 'package-layout.js', 'generate-esm.js', 'lib/temporary-directories.js'])
      fs.copyFileSync(path.join(__dirname, name), path.join(root, 'scripts', name));
    fs.writeFileSync(
      path.join(root, 'package.json'),
      JSON.stringify({
        name: 'fixture',
        version: '8.2.1',
        license: 'MIT',
        engines: { node: '>=22' },
        devDependencies: { typescript: '5.8.3' }
      })
    );
    fs.writeFileSync(path.join(root, 'index.js'), "'use strict';\nexports.example = require('./src/example');\n");
    fs.mkdirSync(path.join(root, 'src'));
    fs.writeFileSync(
      path.join(root, 'src/example.js'),
      'function example(value) { return value; }\nmodule.exports = example;\n'
    );
    fs.writeFileSync(path.join(root, 'scripts/API.template.md'), reference);
    fs.writeFileSync(
      path.join(root, 'scripts/README.template.md'),
      '# Fixture\n\n{{VERSION}} {{NODE_ENGINE}} {{NODE_MIN_VERSION}} {{API_COUNT}}\n\n## Contents\n\n{{TOC}}\n\n## API summary\n\n{{API_SUMMARY}}\n\n## Usage\n\nKeep authored prose.\n'
    );
    const run = (...args) =>
      spawnSync(process.execPath, ['scripts/docs.js', ...args], {
        cwd: root,
        encoding: 'utf8',
        env: { ...process.env, NODE_PATH: path.resolve(__dirname, '../node_modules') }
      });
    const generated = run();

    assert.equal(generated.status, 0, generated.stderr);
    const file = path.join(root, 'README.md'),
      expected = fs.readFileSync(file, 'utf8');

    assert.match(expected, /8\.2\.1 >=8\.0\.0 8\.0\.0 1/);
    assert.match(expected, /docs\/API\.md#examplevalue/);
    assert.match(expected, /\[Usage\]\(#usage\)/);
    assert.match(expected, /Keep authored prose/);
    assert.doesNotMatch(expected, /\[Contents\]\(#contents\)/);
    assert.equal(run('--check').status, 0);
    for (const relative of ['README.md', 'docs/API.md']) {
      const full = path.join(root, relative),
        original = fs.readFileSync(full, 'utf8');

      fs.appendFileSync(full, 'stale\n');
      const stale = fs.readFileSync(full, 'utf8');
      const check = run('--check');

      assert.notEqual(check.status, 0);
      assert.match(check.stderr, /stale/);
      assert.equal(fs.readFileSync(full, 'utf8'), stale);
      fs.writeFileSync(full, original);
    }

    const apiTemplate = path.join(root, 'scripts/API.template.md');

    fs.appendFileSync(apiTemplate, '\n[Broken heading](../README.md#missing)\n');
    assert.notEqual(run().status, 0, 'Missing cross-document anchors must fail');
    assert.notEqual(run('--unknown').status, 0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
test('API coverage requires complete entries, not just summary rows', () => {
  const api = { example: () => 1 };
  const current = reference.replace('{{TOC}}', '');

  assert.match(render.summary(current, api), /examplevalue/);
  assert.throws(() => render.summary(current, { ...api, missing: () => 0 }), /Document public API/);
  assert.throws(() => render.summary(current.replace('**Parameters**', 'Parameters'), api), /parameters/);
  assert.throws(() => render.summary(current.replace('**Returns:**', 'Returns:'), api), /return contract/);
  assert.throws(() => render.summary(current.replace('**Examples**', 'Examples'), api), /examples/);
  assert.throws(() => render.summary(current + '\n### `example(value)`\n\nDuplicate.\n', api), /Duplicate/);
});
test('headings ignore fenced examples and disambiguate repeated names', () => {
  assert.deepEqual(
    render
      .headings('# Test\n\n## Same\n' + fence + 'javascript\n## Hidden\n' + fence + '\n## Same')
      .map((h) => h.anchor),
    ['test', 'same', 'same-1']
  );
});

test('documented result instrumentation checks values, errors and multiline calls in both formats', () => {
  const { runExample, instrument } = require('./test-examples.js');
  const root = path.resolve(__dirname, '../package');
  const example = {
    name: 'instrumentation probe',
    language: 'javascript',
    code: [
      "const A = require('go-arrays');",
      'A.count(',
      '  [1, 1], 1',
      '); // => 2',
      'A.contains(null, 1); // => throws TypeError',
      "const result = A.search(['a', 'b'], 'b'); // => { index: 1, value: 'b' }"
    ].join('\n')
  };

  assert.equal(instrument(example.code).assertions, 3);
  for (const format of [undefined, 'esm']) {
    assert.equal(runExample(example, root, root, format), 3);
    assert.throws(
      () => runExample({ ...example, code: example.code.replace('// => 2', '// => 99') }, root, root, format),
      /instrumentation probe/
    );
    assert.throws(
      () =>
        runExample(
          { ...example, code: example.code.replace('throws TypeError', 'throws RangeError') },
          root,
          root,
          format
        ),
      /instrumentation probe/
    );
  }
});

test('public JSDoc type references resolve in CommonJS and generated ESM source', () => {
  const ts = require('typescript');
  const root = path.resolve(__dirname, '..');
  const names = Object.keys(require(root));
  const files = names
    .flatMap((name) => ['src/' + name + '.js', 'package/esm/' + name + '.mjs'])
    .map((file) => path.join(root, file));
  const program = ts.createProgram(files, {
    allowJs: true,
    checkJs: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext
  });
  const problems = [];

  for (const file of files) {
    const source = program.getSourceFile(file);
    const comments = [];

    function visit(node) {
      if (node.jsDoc) comments.push(...node.jsDoc);
      ts.forEachChild(node, visit);
    }

    visit(source);
    for (const diagnostic of program.getSemanticDiagnostics(source)) {
      if (comments.some((comment) => diagnostic.start >= comment.pos && diagnostic.start < comment.end)) {
        problems.push(path.relative(root, file) + ': ' + ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
      }
    }
  }

  assert.deepEqual(problems, [], 'Public JSDoc annotations must resolve without relying on implicit type names');
});

test('public source, root overload and focused declaration descriptions agree', () => {
  const ts = require('typescript');
  const root = path.resolve(__dirname, '..');
  const normalize = (value) => String(value).replace(/\s+/g, ' ').trim();
  const read = (file) =>
    ts.createSourceFile(file, fs.readFileSync(path.join(root, file), 'utf8'), ts.ScriptTarget.Latest, true);
  const descriptions = new Map();

  for (const name of Object.keys(require(root))) {
    const source = read('src/' + name + '.js');
    const declaration = source.statements.find((node) =>
      node.jsDoc?.some((doc) => source.text.slice(doc.pos, doc.end).includes('@see'))
    );

    assert.ok(declaration, name + ' source description');
    descriptions.set(name, normalize(declaration.jsDoc[0].comment));
    for (const file of ['src/' + name + '.d.ts', 'package/esm/' + name + '.d.mts']) {
      const leaf = read(file);
      const doc = leaf.statements.find((node) => node.jsDoc?.length)?.jsDoc[0];

      assert.ok(doc, file + ' description');
      assert.equal(normalize(doc.comment), descriptions.get(name), file);
    }
  }

  function visit(node) {
    if (ts.isFunctionDeclaration(node)) {
      assert.equal(normalize(node.jsDoc?.[0]?.comment), descriptions.get(node.name.text), node.name.text + ' overload');
    }

    ts.forEachChild(node, visit);
  }

  visit(read('index.d.ts'));
});

test('public helper types have reference entries and CJS/ESM declaration tooltips', () => {
  const ts = require('typescript');
  const root = path.resolve(__dirname, '..');
  const read = (file) =>
    ts.createSourceFile(file, fs.readFileSync(path.join(root, file), 'utf8'), ts.ScriptTarget.Latest, true);
  const commonjs = read('index.d.ts');
  const namespace = commonjs.statements.find((node) => ts.isModuleDeclaration(node) && node.name.text === 'Arrays');
  const helpers = namespace.body.statements.filter(
    (node) => ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)
  );
  const esm = read('index.d.mts');
  const reference = fs.readFileSync(path.join(root, 'scripts/API.template.md'), 'utf8');
  const documented = new Set(
    reference
      .split('\n')
      .filter((line) => line.startsWith('| ' + q))
      .map((line) => line.split(q)[1].split('<')[0])
  );

  assert.ok(helpers.length > 0);
  for (const helper of helpers) {
    const name = helper.name.text;

    assert.ok(documented.has(name), name + ' needs a public helper-type reference entry');
    assert.ok(ts.getTextOfJSDocComment(helper.jsDoc?.[0]?.comment), name + ' needs a CommonJS tooltip');
    const alias = esm.statements.find((node) => ts.isTypeAliasDeclaration(node) && node.name.text === name);

    assert.ok(alias, name + ' needs an ES module type export');
    assert.ok(ts.getTextOfJSDocComment(alias.jsDoc?.[0]?.comment), name + ' needs an ES module tooltip');
  }
});
