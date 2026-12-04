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
    for (const relative of ['test.js', 'run-node-tests.js', 'lib/temporary-directories.js']) {
      const source = path.join(__dirname, relative);

      if (fs.existsSync(source)) {
        fs.mkdirSync(path.dirname(path.join(root, 'scripts', relative)), { recursive: true });
        fs.copyFileSync(source, path.join(root, 'scripts', relative));
      }
    }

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
function withTypeFixture(t, replacement, extra = '') {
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
      "import {value} from 'go-arrays'; const numberValue:number=value; void numberValue;" + extra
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
function discoveryFixture(t, source, temporaryAncestor = false) {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-discovery-test-'));
  const root = temporaryAncestor ? path.join(scratch, 'temp', 'fixture') : scratch;

  fs.mkdirSync(root, { recursive: true });
  t.after(() => fs.rmSync(scratch, { recursive: true, force: true }));
  for (const name of ['scripts', 'test', 'package']) fs.mkdirSync(path.join(root, name));
  for (const name of [
    'test.js',
    'esm-setup.mjs',
    'run-node-tests.js',
    'lib/temporary-directories.js',
    'lib/coverage-inventory.js'
  ]) {
    if (fs.existsSync(path.join(__dirname, name))) {
      fs.mkdirSync(path.dirname(path.join(root, 'scripts', name)), { recursive: true });
      fs.copyFileSync(path.join(__dirname, name), path.join(root, 'scripts', name));
    }
  }

  fs.writeFileSync(path.join(root, 'index.js'), "exports.kind='cjs';");
  fs.writeFileSync(path.join(root, 'package/index.mjs'), "export default {kind:'esm'};");
  fs.writeFileSync(path.join(root, 'test/selected.test.js'), source);
  fs.writeFileSync(path.join(root, 'test/not-runtime.js'), "throw Error('must not be discovered');");

  const run = (args = [], expected = 'cjs', overrides = {}) => {
    const env = { ...process.env, EXPECT_FORMAT: expected };

    delete env.NODE_TEST_CONTEXT;
    delete env.ARRAYS_TEST_ROOT;
    delete env.NODE_OPTIONS;
    Object.assign(env, overrides);

    const reporter = /^--coverage(?:-esm)?$/.test(args[0]) ? [] : ['--test-reporter=tap'];

    return spawnSync(process.execPath, ['scripts/test.js', ...reporter, ...args], {
      cwd: root,
      env,
      encoding: 'utf8',
      timeout: 10000
    });
  };

  run.root = root;

  return run;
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

for (const [format, flag, tree, suffix] of [
  ['cjs', '--coverage', 'src', 'js'],
  ['esm', '--coverage-esm', 'package/esm', 'mjs']
]) {
  test(`${format} coverage rejects an unloaded module despite 100% observed coverage`, (t) => {
    const run = discoveryFixture(
      t,
      "require('../index.js'); require('node:test')('selected', async () => { await import('../index.mjs'); });"
    );

    fs.writeFileSync(path.join(run.root, 'index.mjs'), 'export default 1;');
    fs.mkdirSync(path.join(run.root, tree, 'nested', 'temp'), { recursive: true });
    fs.writeFileSync(path.join(run.root, tree, 'nested', 'temp', 'draft.' + suffix), 'experiment');
    const passing = run([flag], format);

    checkExit(passing, true);
    assert.match(passing.stdout, /# all files\s*\|\s*100\.00\s*\|\s*100\.00\s*\|\s*100\.00/);
    fs.writeFileSync(path.join(run.root, tree, 'nested', 'unloaded.' + suffix), '/* unused fixture */');
    const failing = run([flag], format);

    checkExit(failing, false);
    assert.match(failing.stdout, /# all files\s*\|\s*100\.00\s*\|\s*100\.00\s*\|\s*100\.00/);
    assert.ok(failing.stderr.includes('Missing source coverage entry: ' + tree + '/nested/unloaded.' + suffix));
  });
}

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

test('type mutation rejects unrelated declaration diagnostics', (t) => {
  const result = withTypeFixture(
    t,
    'export const value: number; export interface X { name: string } export interface Y extends X { name: number }'
  )();

  checkExit(result, false);
  assert.match(result.stderr, /not caught by expected contract diagnostic/);
});

test('type mutation rejects mixed consumer and declaration diagnostics', (t) => {
  const result = withTypeFixture(
    t,
    'export const value: string; export interface X { name: string } export interface Y extends X { name: number }'
  )();

  checkExit(result, false);
  assert.match(result.stderr, /not caught by expected contract diagnostic/);
});

test('type mutation requires its pristine fixture to pass with identical compiler options', (t) => {
  const result = withTypeFixture(t, 'export const value: 1;', 'const checked: number = [42][3]; void checked;')();

  checkExit(result, false);
  assert.match(result.stderr, /pristine fixture failed/);
});

for (const failing of [false, true]) {
  test('runtime discovery clears inherited test context for a ' + (failing ? 'failing' : 'passing') + ' suite', (t) => {
    const run = discoveryFixture(
      t,
      failing
        ? "require('node:test')('selected', () => require('node:assert/strict').fail('deliberate failure'));"
        : "require('node:test')('selected', () => require('node:assert/strict').equal(1, 1));"
    );
    const result = run([], 'cjs', { NODE_TEST_CONTEXT: 'child-v8' });

    checkExit(result, !failing);
    assert.match(result.stdout, /# tests 1/);
    assert.doesNotMatch(result.stderr, /skipping running files/);
  });
}

for (const folder of ['temp', '.tmp', ...(process.platform === 'win32' ? ['TeMp', '.TmP'] : [])]) {
  test('syntax verification ignores nested ' + folder + ' experiments and retains valid controls', (t) => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-syntax-scope-'));

    t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
    fs.mkdirSync(path.join(directory, 'scripts/lib'), { recursive: true });
    fs.mkdirSync(path.join(directory, 'src', folder), { recursive: true });
    fs.copyFileSync(path.join(__dirname, 'test-syntax.js'), path.join(directory, 'scripts/test-syntax.js'));
    const policy = path.join(__dirname, 'lib/temporary-directories.js');

    if (fs.existsSync(policy)) fs.copyFileSync(policy, path.join(directory, 'scripts/lib/temporary-directories.js'));
    fs.writeFileSync(path.join(directory, 'src', folder, 'experiment.js'), 'not valid JavaScript');
    fs.writeFileSync(path.join(directory, 'src/value.js'), 'module.exports = 1;');
    const run = () =>
      spawnSync(process.execPath, ['scripts/test-syntax.js'], { cwd: directory, encoding: 'utf8', timeout: 10000 });

    checkExit(run(), true);
    assert.equal(fs.readFileSync(path.join(directory, 'src', folder, 'experiment.js'), 'utf8'), 'not valid JavaScript');
    fs.writeFileSync(path.join(directory, 'src/value.js'), 'const broken = ;');
    checkExit(run(), false);
  });
}

for (const folder of ['TeMp', '.TmP']) {
  test('coverage excludes Windows ' + folder + ' experiments', { skip: process.platform !== 'win32' }, (t) => {
    const run = discoveryFixture(
      t,
      "require('../src/" +
        folder +
        "/draft'); require('node:test')('selected', () => require('node:assert/strict').equal(require('../src/value')(), 1));"
    );

    fs.mkdirSync(path.join(run.root, 'src', folder), { recursive: true });
    fs.writeFileSync(path.join(run.root, 'src/value.js'), 'module.exports = () => 1;');
    fs.writeFileSync(path.join(run.root, 'src', folder, 'draft.js'), 'module.exports = () => 2;');
    const result = run([
      '--experimental-test-coverage',
      '--test-coverage-include=src/**/*.js',
      '--test-coverage-include=src/**/' + folder + '/*.js',
      '--test-coverage-lines=100',
      '--test-coverage-functions=100'
    ]);

    checkExit(result, true);
    assert.match(result.stdout, /# tests 1/);
    assert.doesNotMatch(result.stdout, /draft.js/);
    assert.match(result.stdout, /value.js/);
  });
}

test('runtime compatibility copies regular fixtures and leaves temporary directories untouched', (t) => {
  const vm = require('node:vm');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-runtime-scope-'));

  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.mkdirSync(path.join(directory, 'scripts'));
  fs.mkdirSync(path.join(directory, 'test/compatibility/temp'), { recursive: true });
  fs.mkdirSync(path.join(directory, 'consumer'));
  for (const name of ['commonjs.js', 'esm.mjs', 'behavior.js', 'consumer.cts', 'consumer.mts'])
    fs.writeFileSync(path.join(directory, 'test/compatibility', name), 'fixture');
  fs.writeFileSync(path.join(directory, 'test/compatibility/temp/draft.js'), 'experiment');
  const module = { exports: {} };

  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'test-runtime.js'), 'utf8'), {
    module,
    __dirname: path.join(directory, 'scripts'),
    process,
    require(name) {
      if (name === 'node:child_process') {
        return {
          execFileSync(_executable, args) {
            if (args[0] === '--version') {
              return 'vfixture\n';
            }

            if (String(args[0]).endsWith('commonjs.js')) {
              return 'vfixture: CommonJS root, legacy subpaths and array behavior consumer contracts passed\n';
            }

            if (String(args[0]).endsWith('consumer.cjs')) {
              return 'vfixture: compiled TypeScript CommonJS consumer contracts passed\n';
            }

            return '';
          }
        };
      }

      return require(name);
    }
  });
  const consumer = path.join(directory, 'consumer');

  assert.doesNotThrow(() => module.exports.runInstalled(consumer, process.execPath, false));
  assert.deepEqual(fs.readdirSync(path.join(consumer, 'compatibility')).sort(), [
    'behavior.js',
    'commonjs.js',
    'consumer.cts',
    'consumer.mts',
    'esm.mjs'
  ]);
  assert.equal(fs.readFileSync(path.join(directory, 'test/compatibility/temp/draft.js'), 'utf8'), 'experiment');
});

test('runtime options reject duplicates instead of silently changing the requested consumer', (t) => {
  const { parseArguments } = require('./test-runtime');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-option-test-'));

  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const tarball = path.join(directory, 'candidate.tgz');

  fs.writeFileSync(tarball, 'fixture');
  for (const args of [
    ['--node', process.execPath, '--node', process.execPath],
    ['--tarball', tarball, '--tarball', tarball],
    ['--esm', '--esm']
  ]) {
    assert.throws(() => parseArguments(args), /Duplicate option/);
  }

  assert.equal(parseArguments(['--node', process.execPath, '--tarball', tarball, '--esm']).tarball, tarball);
});

for (const called of [false, true]) {
  test('coverage retains real source beneath a temporary ancestor, called=' + called, (t) => {
    const body = called
      ? "const real=require('../src/real'); require('node:test')('selected', () => require('node:assert/strict').equal(real(), 1));"
      : "require('../src/real'); require('node:test')('selected', () => require('node:assert/strict').ok(true));";
    const run = discoveryFixture(t, body, true);

    fs.mkdirSync(path.join(run.root, 'src'));
    fs.writeFileSync(path.join(run.root, 'src/real.js'), 'module.exports = () => 1;');
    const result = run([
      '--experimental-test-coverage',
      '--test-coverage-include=src/**/*.js',
      '--test-coverage-functions=100'
    ]);

    checkExit(result, called);
    assert.match(result.stdout, /real.js/);
  });
}

test(
  'Windows test processes clear case variants of inherited test context',
  { skip: process.platform !== 'win32' },
  (t) => {
    const run = discoveryFixture(
      t,
      "require('node:test')('selected', () => require('node:assert/strict').fail('deliberate failure')); "
    );
    const result = run([], 'cjs', { node_test_context: 'child-v8' });

    checkExit(result, false);
    assert.match(result.stdout, /# tests 1/);
  }
);
