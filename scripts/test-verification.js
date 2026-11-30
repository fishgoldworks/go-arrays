'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { replaceMutation } = require('./lib/mutation-source');

// These cases execute the edited program, not just the replacement text.
for (const [label, source] of [
  ['comment', '// exports.answer = 1;\nexports.answer =\n 1;'],
  ['string', 'exports.note = "exports.answer = 1;";\nexports.answer =\n 1;']
]) {
  test(`mutation anchor selects executable tokens rather than a ${label}`, () => {
    const changed = replaceMutation(source, 'exports.answer = 1;', 'exports.answer = 2;', label);
    const result = {};

    new Function('exports', changed)(result);
    assert.equal(result.answer, 2);
    if (label === 'string') assert.equal(result.note, 'exports.answer = 1;');
    else assert.ok(changed.startsWith('// exports.answer = 1;'));
  });
}

test('mutation anchor rejects two executable matches with different whitespace', () => {
  assert.throws(
    () =>
      replaceMutation(
        'exports.answer = 1;\nexports.answer =\n1;',
        'exports.answer = 1;',
        'exports.answer = 2;',
        'ambiguous'
      ),
    /exactly once/
  );
});
test('mutation anchor rejects comments-only and string-only matches', () => {
  for (const source of ['// exports.answer = 1;', 'exports.note = "exports.answer = 1;";']) {
    assert.throws(
      () => replaceMutation(source, 'exports.answer = 1;', 'exports.answer = 2;', 'absent'),
      /exactly once/
    );
  }
});
test('mutation anchor handles formatter changes, literal dollars and regular-expression tokens', () => {
  const changed = replaceMutation(
    "exports.answer = /a+/.test('aaa');",
    'exports.answer=/a+/.test("aaa");',
    'exports.answer = "$&";',
    'formatter'
  );
  const result = {};

  new Function('exports', changed)(result);
  assert.equal(result.answer, '$&');
});
test('runtime test discovery fails when no files are selected', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-runner-test-'));

  try {
    fs.mkdirSync(path.join(root, 'scripts'));
    fs.mkdirSync(path.join(root, 'test'));
    fs.copyFileSync(path.join(__dirname, 'test.js'), path.join(root, 'scripts/test.js'));
    const result = spawnSync(process.execPath, ['scripts/test.js'], { cwd: root, encoding: 'utf8' });

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /No runtime tests/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
const ts = require('typescript');
const compilerModules = path.dirname(path.dirname(require.resolve('typescript/package.json')));

function withFixture(
  t,
  { code = "test('selected', () => assert.equal(A.value, 1));", mutations, typeMode = false } = {}
) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-evidence-test-'));

  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(__dirname, path.join(root, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(root, 'src'));
  fs.mkdirSync(path.join(root, 'test'));
  fs.writeFileSync(path.join(root, 'index.js'), 'exports.value = 1;');
  fs.writeFileSync(
    path.join(root, 'package.json'),
    JSON.stringify({ name: 'go-arrays', version: '0.3.8', type: 'commonjs' })
  );
  fs.writeFileSync(
    path.join(root, 'test/regressions.test.js'),
    "const test=require('node:test'); const assert=require('node:assert/strict'); const fs=require('node:fs'); const path=require('node:path'); const A=require('..');\n" +
      code
  );
  const runner = typeMode ? 'test-type-mutations.js' : 'test-mutations.js';
  const file = path.join(root, 'scripts', runner);
  const source = fs.readFileSync(file, 'utf8');
  const ast = ts.createSourceFile(runner, source, ts.ScriptTarget.Latest, true);
  let initializer;

  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'mutations') initializer = node.initializer;
    ts.forEachChild(node, visit);
  }

  visit(ast);
  assert.ok(initializer, 'The registry must remain explicit fixture data');
  const entries = mutations || [['fixture', 'index.js', 'exports.value = 1;', 'exports.value = 2;', 'selected']];
  // Replace registry data only. Execute the actual orchestration and result classifier unchanged.
  const data = typeMode ? entries : JSON.stringify(entries);

  fs.writeFileSync(file, source.slice(0, initializer.getStart(ast)) + data + source.slice(initializer.end));

  return {
    root,
    run() {
      const env = { ...process.env, NODE_PATH: compilerModules, ARRAYS_TEST_ROOT: '', NODE_OPTIONS: '' };

      delete env.NODE_TEST_CONTEXT;

      return spawnSync(process.execPath, [file], { cwd: root, encoding: 'utf8', timeout: 15000, env });
    }
  };
}

function checkExit(result, success) {
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  if (success) assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
  else assert.notEqual(result.status, 0, result.stdout + '\n' + result.stderr);
}

test('runtime mutation requires a passing pristine selected test', (t) => {
  const { run } = withFixture(t, { code: "test('selected', () => assert.fail('pre-existing failure'));" });

  checkExit(run(), false);
});
test('runtime mutation does not credit an unrelated teardown assertion', (t) => {
  const { run } = withFixture(t, {
    code: "test('selected', () => {}); test.after(() => { if(A.value === 2) assert.fail('unrelated hook'); });"
  });

  checkExit(run(), false);
});
test('runtime mutation rejects duplicate selected test names', (t) => {
  const { run } = withFixture(t, {
    code: "test('selected', () => assert.equal(A.value,1)); test('selected', () => assert.equal(A.value,1));"
  });

  checkExit(run(), false);
});
for (const [label, code] of [
  ['survivor', "test('selected', () => assert.ok(true));"],
  ['missing test', "test('different', () => assert.equal(A.value,1));"],
  ['skipped test', "test('selected',{skip:true},() => assert.equal(A.value,1));"],
  ['todo test', "test('selected',{todo:true},() => assert.equal(A.value,1));"],
  ['module error', "if(A.value === 2) require('./missing.js'); test('selected', () => assert.equal(A.value,1));"],
  ['ordinary error', "test('selected', () => {if(A.value===2) throw Error('not an assertion');});"],
  ['early exit', "if(A.value===2) process.exit(0); test('selected', () => assert.equal(A.value,1));"],
  [
    'timeout',
    "test('selected',{timeout:15},async() => {if(A.value===2) await new Promise(resolve=>setTimeout(resolve,80));});"
  ]
])
  test(`runtime mutation rejects ${label}`, (t) => checkExit(withFixture(t, { code }).run(), false));
test('runtime mutation credits a clean-to-failing selected assertion', (t) => checkExit(withFixture(t).run(), true));
test('mutation workers retain their workspaces until all started work settles', (t) => {
  const { root, run } = withFixture(t, {
    mutations: [
      ['fails', 'index.js', 'exports.value = 1;', 'exports.value = 2;', 'fast'],
      ['slow', 'index.js', 'exports.value = 1;', 'exports.value = 2;', 'slow']
    ],
    code: `
  test('fast',()=>{ if(A.value===2) throw Error('infrastructure failure'); });
  test('slow',async()=>{
   await new Promise(resolve=>setTimeout(resolve,300));
   fs.appendFileSync(process.env.OBSERVATIONS, String(fs.existsSync(__dirname))+'\\n');
   assert.equal(A.value,1);
  });`
  });
  const observations = path.join(root, 'observations.txt');
  const previous = process.env.OBSERVATIONS;

  process.env.OBSERVATIONS = observations;
  let result;

  try {
    result = run();
  } finally {
    if (previous === undefined) delete process.env.OBSERVATIONS;
    else process.env.OBSERVATIONS = previous;
  }

  checkExit(result, false);
  const lines = fs.readFileSync(observations, 'utf8').trim().split('\n');

  assert.ok(lines.length > 0);
  assert.ok(
    lines.every((line) => line === 'true'),
    'A live worker lost its workspace: ' + lines.join(',')
  );
});
function withTypeFixture(t, replacement) {
  const { root, run } = withFixture(t, {
    typeMode: true,
    mutations: `[
  ['append widens destination','index.d.ts','export const value: number;',
  ${JSON.stringify(replacement)},false,/not assignable/]
 ]`
  });
  const pkg = path.join(root, 'package');

  fs.mkdirSync(path.join(pkg, 'src'), { recursive: true });
  fs.mkdirSync(path.join(pkg, 'esm'));
  fs.writeFileSync(
    path.join(pkg, 'package.json'),
    JSON.stringify({
      name: 'go-arrays',
      version: '0.3.8',
      type: 'commonjs',
      exports: { '.': { types: './index.d.ts', default: './index.js' } }
    })
  );
  fs.writeFileSync(path.join(pkg, 'index.js'), 'exports.value=1;');
  fs.writeFileSync(path.join(pkg, 'index.mjs'), 'export const value=1;');
  fs.writeFileSync(path.join(pkg, 'index.d.ts'), 'export const value: number;');
  fs.writeFileSync(path.join(pkg, 'index.d.mts'), 'export const value: number;');
  for (const dir of ['types', 'types-exact']) {
    fs.mkdirSync(path.join(root, 'test', dir));
    fs.writeFileSync(
      path.join(root, 'test', dir, 'inference-contracts.cts'),
      "import {value} from 'go-arrays'; const numberValue:number=value; void numberValue;"
    );
    fs.copyFileSync(
      path.join(root, 'test', dir, 'inference-contracts.cts'),
      path.join(root, 'test', dir, 'inference-contracts.mts')
    );
    fs.writeFileSync(
      path.join(root, 'test', dir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ES2022',
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
          strict: true,
          noEmit: true,
          types: [],
          exactOptionalPropertyTypes: dir === 'types-exact'
        },
        include: ['*.cts']
      })
    );
  }

  return run;
}

test('type mutation rejects syntax errors even alongside an expected contract diagnostic', (t) => {
  const result = withTypeFixture(t, 'export const value: string; export type Broken = ;')();

  checkExit(result, false);
  assert.match(result.stderr, /not caught by expected contract diagnostic/);
});
test('type mutation credits the intended fixture diagnostic with valid declarations', (t) => {
  const result = withTypeFixture(t, 'export const value: string;')();

  checkExit(result, true);
  assert.match(result.stdout, /Caught type regression: append widens destination/);
});
test('runtime mutation recognizes an assertion containing function-valued data', (t) => {
  const { run } = withFixture(t, {
    code: "test('selected', () => assert.deepEqual(A.value===1 ? [A.value] : [], A.value===1 ? [1] : [()=>{}]));"
  });

  checkExit(run(), true);
});
test('runtime mutation rejects an ordinary error that quotes an assertion message', (t) => {
  const { run } = withFixture(t, {
    code: "test('selected', () => {if(A.value===2) throw Error('Expected values to be strictly deep-equal');});"
  });

  checkExit(run(), false);
});
test('syntax failures wrapped by an assertion are not credited as mutations', (t) => {
  const { root, run } = withFixture(t, {
    mutations: [['invalid syntax', 'src/value.js', 'module.exports = 1;', 'module.exports = ;', 'selected']],
    code: "test('selected', () => assert.doesNotThrow(() => require('../src/value.js')));"
  });

  fs.writeFileSync(path.join(root, 'src/value.js'), 'module.exports = 1;');
  checkExit(run(), false);
});
function discoveryFixture(t, source) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-discovery-test-'));

  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const name of ['scripts', 'test', 'package']) fs.mkdirSync(path.join(root, name));
  for (const name of ['test.js', 'esm-setup.mjs'])
    fs.copyFileSync(path.join(__dirname, name), path.join(root, 'scripts', name));
  fs.writeFileSync(path.join(root, 'index.js'), "exports.kind='cjs';");
  fs.writeFileSync(path.join(root, 'package/index.mjs'), "export default {kind:'esm'};");
  fs.writeFileSync(path.join(root, 'test/selected.test.js'), source);
  fs.writeFileSync(path.join(root, 'test/not-runtime.js'), "throw Error('must not be discovered');");

  return (args = [], expected = 'cjs') => {
    const env = { ...process.env, EXPECT_FORMAT: expected };

    delete env.NODE_TEST_CONTEXT;
    delete env.ARRAYS_TEST_ROOT;
    delete env.NODE_OPTIONS;

    return spawnSync(process.execPath, ['scripts/test.js', '--test-reporter=tap', ...args], {
      cwd: root,
      env,
      encoding: 'utf8',
      timeout: 10000
    });
  };
}

test('runtime discovery and ESM preload exercise the requested implementation', (t) => {
  const run = discoveryFixture(
    t,
    `
  const test=require('node:test'),assert=require('node:assert/strict');
  const A=globalThis[Symbol.for('go-arrays.test.esm')] || require('..');
  test('format identity',()=>assert.equal(A.kind,process.env.EXPECT_FORMAT));`
  );

  for (const [args, format] of [
    [[], 'cjs'],
    [['--import', './scripts/esm-setup.mjs'], 'esm']
  ]) {
    const result = run(args, format);

    checkExit(result, true);
    assert.match(result.stdout, /# tests 1/);
    assert.match(result.stdout, /# pass 1/);
  }

  checkExit(run(['--import', './scripts/esm-setup.mjs'], 'cjs'), false);
});
test('runtime discovery propagates assertion failures', (t) => {
  const run = discoveryFixture(
    t,
    "require('node:test')('fails',()=>require('node:assert/strict').fail('expected failure')); "
  );
  const result = run();

  checkExit(result, false);
  assert.match(result.stdout, /# fail 1/);
});
test('runtime discovery propagates abnormal test-worker termination', (t) => {
  const run = discoveryFixture(t, "process.kill(process.pid,'SIGTERM');");
  const result = run();

  checkExit(result, false);
  assert.match(result.stdout, /# fail 1/);
  // Windows reports a terminated worker as exit code 1 without a POSIX signal name.
  assert.match(result.stdout, process.platform === 'win32' ? /exitCode: 1/ : /signal: (?:SIGTERM|'SIGTERM')\r?\n/);
});
