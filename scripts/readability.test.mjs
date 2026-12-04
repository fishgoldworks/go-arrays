import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import * as prettier from 'prettier';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const options = JSON.parse(fs.readFileSync(path.join(root, '.prettierrc.json'), 'utf8'));
const selected = ['jsdoc/lines-before-block', '@stylistic/padding-line-between-statements'];
const checker = (fix = false) =>
  new ESLint({ cwd: root, fix: fix ? (message) => selected.includes(message.ruleId) : false });

async function format(source, relative) {
  const filePath = path.join(root, relative);
  const normalized = await prettier.format(source, { ...options, filepath: filePath });
  const [result] = await checker(true).lintText(normalized, { filePath });
  const output = result.output || normalized;

  assert.deepEqual(result.messages, []);
  assert.equal(await prettier.format(output, { ...options, filepath: filePath }), output);
  const [second] = await checker(true).lintText(output, { filePath });

  assert.deepEqual(second.messages, []);
  assert.equal(second.output || output, output);

  return output;
}

for (const [file, source] of [
  ['src/readability-fixture.js', 'exports.first = 1; // explanation\n/** Second value. */\nexports.second = 2;\n'],
  [
    'test/types/readability-fixture.ts',
    'export const first = 1; // explanation\n/** Second value. */\nexport const second = 2;\n'
  ],
  [
    'readability-fixture.d.ts',
    'export declare const first: number; // explanation\n/** Second value. */\nexport declare const second: number;\n'
  ]
]) {
  test('readability separates documented units in ' + file, async () => {
    const output = await format(source, file);

    assert.match(output, /explanation\n\n\/\*\* Second value/);
    assert.match(output, /Second value\. \*\/\nexport/);
  });
}

test('readability separates setup and final return while retaining declaration groups', async () => {
  const output = await format(
    'exports.read = function () { const first = 1; const second = 2; exports.value = first; return second; };',
    'src/readability-fixture.js'
  );

  assert.match(output, /const first = 1;\n {2}const second = 2;\n\n {2}exports.value/);
  assert.match(output, /exports.value = first;\n\n {2}return second/);
  const [invalid] = await checker().lintText('exports.read = function (value) { if (value) return 1; };', {
    filePath: path.join(root, 'src/readability-fixture.js')
  });

  assert.ok(invalid.messages.some((message) => message.ruleId === 'no-restricted-syntax'));
});

test('readability preserves trailing next-line directives and reports unrelated correctness errors', async () => {
  const source =
    'exports.read = function () {\n  const before = 1; // eslint-disable-next-line no-undef\n  return missing + before;\n};\n';
  const output = await format(source, 'src/readability-fixture.js');

  assert.match(output, /const before = 1;\n\n {2}\/\/ eslint-disable-next-line no-undef\n {2}return missing/);
  const [control] = await checker().lintText(output.replace('// eslint-disable-next-line no-undef\n', ''), {
    filePath: path.join(root, 'src/readability-fixture.js')
  });

  assert.ok(control.messages.some((message) => message.ruleId === 'no-undef'));
});

test('readability reports spacing inside counted coverage spans without moving its target', async () => {
  const source =
    'exports.read = function (ready) {\n  /* node:coverage ignore next 2 */\n  const before = ready;\n  return before ? before : false;\n};\n';
  const filePath = path.join(root, 'src/readability-fixture.js');
  const normalized = await prettier.format(source, { ...options, filepath: filePath });
  const [result] = await checker(true).lintText(normalized, { filePath });

  assert.equal(result.output || normalized, normalized);
  assert.ok(result.messages.some((message) => message.ruleId === '@stylistic/padding-line-between-statements'));
  const control = normalized.replace('/* node:coverage ignore next 2 */\n', '');
  const [withoutDirective] = await checker(true).lintText(control, { filePath });

  assert.deepEqual(withoutDirective.messages, []);
  assert.match(withoutDirective.output, /const before = ready;\n\n {2}return before/);
});

test('readability retains externally owned checker rules and temporary/generated exclusions', async () => {
  const lint = checker();
  const config = await lint.calculateConfigForFile(path.join(root, 'scripts/lib/check-library-readme.cjs'));

  for (const rule of selected) assert.equal(config.rules[rule][0], 0);
  assert.equal(config.rules['no-undef'][0], 2);
  for (const file of [
    'src/temp/fixture.js',
    'test/.tmp/fixture.ts',
    'package/index.js',
    'artifacts/fixture.js',
    ...(process.platform === 'win32' ? ['src/TeMp/fixture.js', 'test/.TmP/fixture.ts'] : [])
  ]) {
    assert.equal(await lint.isPathIgnored(path.join(root, file)), true, file);
  }
});
