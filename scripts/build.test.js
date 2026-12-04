'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');

function fixture(check) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-build-test-'));

  try {
    for (const name of [
      'src',
      'scripts',
      'docs',
      'index.js',
      'index.d.ts',
      'index.d.mts',
      'README.md',
      'CHANGELOG.md',
      'LICENSE.md',
      'package.json'
    ]) {
      fs.cpSync(path.join(root, name), path.join(directory, name), { recursive: true });
    }

    fs.mkdirSync(path.join(directory, 'package/esm'), { recursive: true });
    fs.writeFileSync(path.join(directory, 'package/esm', 'previous.mjs'), 'previous leaf');
    fs.writeFileSync(path.join(directory, 'package/index.mjs'), 'previous entry');
    fs.writeFileSync(
      path.join(directory, 'inject.cjs'),
      `
const fs = require('node:fs');
const path = require('node:path');
const mode = process.env.ARRAYS_BUILD_FAILURE;
const rename = fs.renameSync;
let replacementFailed = false;
fs.renameSync = (from, to) => {
  if (path.resolve(to) === path.join(__dirname, 'package') &&
      (mode === 'rollback' || (mode === 'replace' && !replacementFailed))) {
    replacementFailed = true;
    throw Error('Injected replacement failure');
  }
  return rename(from, to);
};
const write = fs.writeFileSync;
fs.writeFileSync = (file, ...args) => {
  if (mode === 'write' && String(file).endsWith('append.mjs')) throw Error('Injected write failure');
  return write(file, ...args);
};
const remove = fs.rmSync;
fs.rmSync = (file, ...args) => {
  if (mode === 'cleanup' && path.dirname(file) === __dirname && path.basename(file).startsWith('.go-arrays-build-')) {
    throw Error('Injected cleanup failure');
  }
  return remove(file, ...args);
};
`
    );
    const script = JSON.parse(fs.readFileSync(path.join(directory, 'package.json'))).scripts.build.split(' ')[1];
    const build = (mode = '', args = []) =>
      spawnSync(process.execPath, ['--require', path.join(directory, 'inject.cjs'), script, ...args], {
        cwd: directory,
        encoding: 'utf8',
        timeout: 30_000,
        env: {
          ...process.env,
          ARRAYS_BUILD_FAILURE: mode,
          NODE_PATH: [path.join(root, 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter)
        }
      });

    check(directory, build);
  } finally {
    assert.equal(path.dirname(directory), os.tmpdir());
    fs.rmSync(directory, { recursive: true, force: true, maxRetries: 3 });
  }
}

function preserved(directory, result) {
  assert.ifError(result.error);
  assert.notEqual(result.status, 0, 'Failed builds must report failure');
  assert.equal(fs.readFileSync(path.join(directory, 'package/index.mjs'), 'utf8'), 'previous entry');
  assert.deepEqual(fs.readdirSync(path.join(directory, 'package/esm')), ['previous.mjs']);
  assert.equal(fs.readFileSync(path.join(directory, 'package/esm', 'previous.mjs'), 'utf8'), 'previous leaf');
}

for (const mode of ['write', 'replace']) {
  test(`${mode} failure preserves the complete previous distribution`, () =>
    fixture((directory, build) => {
      preserved(directory, build(mode));
      assert.deepEqual(
        fs.readdirSync(directory).filter((name) => name.startsWith('.go-arrays-build-')),
        []
      );
    }));
}

test('invalid generated JavaScript fails smoke validation before replacement', () =>
  fixture((directory, build) => {
    fs.appendFileSync(path.join(directory, 'src', 'append.js'), '\nconst invalid = ;\n');
    preserved(directory, build());
  }));

test('unsupported build arguments cannot change the distribution', () =>
  fixture((directory, build) => {
    preserved(directory, build('', ['--unknown']));
  }));

test('rollback failure identifies and retains a recoverable previous entry', () =>
  fixture((directory, build) => {
    const result = build('rollback');

    assert.ifError(result.error);
    assert.notEqual(result.status, 0);
    const backups = fs.readdirSync(directory).filter((name) => name.endsWith('-previous'));

    assert.equal(backups.length, 1);
    const backup = path.join(directory, backups[0]);

    assert.ok(result.stderr.includes(backup), 'Error must identify recovery files');
    assert.equal(fs.readFileSync(path.join(backup, 'package/index.mjs'), 'utf8'), 'previous entry');
    assert.equal(fs.readFileSync(path.join(backup, 'package/esm', 'previous.mjs'), 'utf8'), 'previous leaf');
    fs.renameSync(path.join(backup, 'package'), path.join(directory, 'package'));
  }));

test('cleanup errors preserve the original build failure', () =>
  fixture((directory, build) => {
    fs.appendFileSync(path.join(directory, 'src', 'append.js'), '\nconst invalid = ;\n');
    const result = build('cleanup');

    preserved(directory, result);
    assert.match(result.stderr, /SyntaxError/);
    assert.match(result.stderr, /cleanup/i);
  }));

for (const clean of [false, true]) {
  test(`complete build succeeds ${clean ? 'without' : 'with'} previous output`, () =>
    fixture((directory, build) => {
      if (clean) {
        fs.rmSync(path.join(directory, 'package'), { recursive: true });
      }

      const result = build();

      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stdout + result.stderr);
      assert.ok(fs.existsSync(path.join(directory, 'package/esm', 'append.mjs')));
      assert.ok(fs.existsSync(path.join(directory, 'package/esm', 'append.d.mts')));
      assert.ok(!fs.existsSync(path.join(directory, 'package/esm', 'previous.mjs')));
      assert.deepEqual(
        fs.readdirSync(directory).filter((name) => name.startsWith('.go-arrays-build-')),
        []
      );
    }));
}

for (const folder of ['temp', '.tmp']) {
  test('build excludes nested ' + folder + ' experiments without deleting them', () => {
    fixture((directory, build) => {
      const experiment = path.join(directory, 'src/internal', folder, 'unfinished.js');

      fs.mkdirSync(path.dirname(experiment), { recursive: true });
      fs.writeFileSync(experiment, 'this is deliberately invalid JavaScript');
      const result = build();

      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stdout + result.stderr);
      assert.equal(fs.readFileSync(experiment, 'utf8'), 'this is deliberately invalid JavaScript');
      const files = fs.readdirSync(path.join(directory, 'package'), { recursive: true });

      assert.ok(
        files.every((file) => !file.split(path.sep).includes(folder)),
        'Experiments must not ship'
      );
    });
  });
  test('build rejects an import into ' + folder + ' before replacing output', () => {
    fixture((directory, build) => {
      const experiment = path.join(directory, 'src', folder, 'value.js');

      fs.mkdirSync(path.dirname(experiment), { recursive: true });
      const marker = path.join(directory, 'experiment-executed');

      fs.writeFileSync(
        experiment,
        "'use strict';\nrequire('node:fs').writeFileSync(" +
          JSON.stringify(marker) +
          ", 'executed');\nmodule.exports = 1;\n"
      );
      fs.appendFileSync(
        path.join(directory, 'src/append.js'),
        "\nconst experiment = require('./" + folder + "/value');\n"
      );
      const result = build();

      preserved(directory, result);
      assert.match(result.stderr, /Temporary source dependency/);
      assert.equal(fs.existsSync(marker), false, 'Temporary source must never execute');
      for (const args of [['scripts/docs.js'], ['-e', "require('./scripts/package-layout').consumerManifest()"]]) {
        const check = spawnSync(process.execPath, args, {
          cwd: directory,
          encoding: 'utf8',
          env: { ...process.env, NODE_PATH: path.join(root, 'node_modules') }
        });

        assert.notEqual(check.status, 0);
        assert.match(check.stderr, /Temporary source dependency/);
        assert.equal(fs.existsSync(marker), false, 'Metadata discovery must never execute temporary source');
      }
    });
  });
}

for (const expression of [
  "require('./temp/' + 'value')",
  "(() => { const load = require; return load('./temp/value'); })()"
]) {
  test('unsupported dependency syntax is rejected before source execution: ' + expression, () => {
    fixture((directory, build) => {
      const experiment = path.join(directory, 'src/temp/value.js');
      const marker = path.join(directory, 'experiment-executed');

      fs.mkdirSync(path.dirname(experiment), { recursive: true });
      fs.writeFileSync(experiment, "require('node:fs').writeFileSync(" + JSON.stringify(marker) + ", 'executed');\n");
      fs.appendFileSync(path.join(directory, 'src/append.js'), '\nconst experiment = ' + expression + ';\n');
      const result = build();

      preserved(directory, result);
      assert.equal(fs.existsSync(marker), false, 'Temporary source must never execute');
      assert.match(result.stderr, /Unsupported CJS syntax/);
      for (const args of [['scripts/docs.js'], ['-e', "require('./scripts/package-layout').consumerManifest()"]]) {
        const check = spawnSync(process.execPath, args, {
          cwd: directory,
          encoding: 'utf8',
          env: { ...process.env, NODE_PATH: path.join(root, 'node_modules') }
        });

        assert.notEqual(check.status, 0);
        assert.equal(fs.existsSync(marker), false, 'Metadata discovery must never execute temporary source');
        assert.match(check.stderr, /Unsupported CJS syntax/);
      }

      assert.ok(fs.existsSync(experiment), 'Local experiments must be preserved');
    });
  });
}

test('escaped temporary paths are rejected before source execution', () => {
  fixture((directory, build) => {
    const experiment = path.join(directory, 'src/temp/value.js');
    const marker = path.join(directory, 'experiment-executed');

    fs.mkdirSync(path.dirname(experiment), { recursive: true });
    fs.writeFileSync(experiment, "require('node:fs').writeFileSync(" + JSON.stringify(marker) + ", 'executed');\n");
    fs.appendFileSync(path.join(directory, 'src/append.js'), "\nconst experiment = require('./te\\x6dp/value');\n");
    const result = build();

    preserved(directory, result);
    assert.equal(fs.existsSync(marker), false, 'Escaped temporary source must never execute');
    assert.match(result.stderr, /Temporary source dependency/);
  });
});
test('module-like text in comments and strings is ordinary data', () => {
  fixture((directory, build) => {
    fs.appendFileSync(
      path.join(directory, 'src/append.js'),
      '\n// require("./temp/value")\nconst description = "require(\'./temp/value\')";\n'
    );
    const result = build();

    assert.equal(result.status, 0, result.stderr);
  });
});

test('case variants cannot load reserved directories on Windows', { skip: process.platform !== 'win32' }, () => {
  fixture((directory, build) => {
    const experiment = path.join(directory, 'src/temp/value.js');
    const marker = path.join(directory, 'experiment-executed');

    fs.mkdirSync(path.dirname(experiment), { recursive: true });
    fs.writeFileSync(experiment, "require('node:fs').writeFileSync(" + JSON.stringify(marker) + ", 'executed');\n");
    fs.appendFileSync(path.join(directory, 'src/append.js'), "\nconst experiment = require('./TEMP/value');\n");
    const result = build();

    preserved(directory, result);
    assert.equal(fs.existsSync(marker), false, 'Case variants must never execute reserved source');
    assert.match(result.stderr, /Temporary source dependency/);
  });
});

test('ESM generation preserves module-shaped text inside template literals', () => {
  fixture((directory, build) => {
    const text = [
      'const moduleText = `',
      "const harmless = require('./not-an-import');",
      'module.exports = append;',
      '`;',
      'append.moduleText = moduleText;'
    ].join('\n');

    fs.appendFileSync(path.join(directory, 'src/append.js'), '\n' + text + '\n');
    const result = build();

    assert.equal(result.status, 0, result.stdout + result.stderr);
    const comparison = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import assert from 'node:assert/strict';
       import { createRequire } from 'node:module';
       import { pathToFileURL } from 'node:url';
       const require = createRequire(import.meta.url);
       const cjs = require(process.argv[1]);
       const esm = await import(pathToFileURL(process.argv[2]).href);
       assert.equal(esm.default.moduleText, cjs.moduleText, 'Literal data must agree across module formats');`,
        path.join(directory, 'package/src/append.js'),
        path.join(directory, 'package/esm/append.mjs')
      ],
      { encoding: 'utf8' }
    );

    assert.equal(comparison.status, 0, comparison.stdout + comparison.stderr);
  });
});

for (const folder of ['Temp', '.TMP']) {
  for (const unfinished of [false, true]) {
    test(
      'Windows build excludes ' + folder + ' ' + (unfinished ? 'unfinished' : 'valid') + ' experiments in every format',
      { skip: process.platform !== 'win32' },
      () => {
        fixture((directory, build) => {
          const experiment = path.join(directory, 'src/internal', folder, 'r8-draft.js');
          const declaration = experiment.replace(/\.js$/, '.d.ts');
          const content = unfinished
            ? 'this is deliberately invalid JavaScript'
            : "'use strict';\nmodule.exports = 1;\n";

          fs.mkdirSync(path.dirname(experiment), { recursive: true });
          fs.writeFileSync(experiment, content);
          fs.writeFileSync(declaration, 'declare const value: 1; export = value;\n');
          const result = build();

          assert.ifError(result.error);
          assert.equal(result.status, 0, result.stdout + result.stderr);
          const files = fs.readdirSync(path.join(directory, 'package'), { recursive: true });

          assert.ok(
            files.every((file) => !file.split(path.sep).some((part) => part.toLowerCase() === folder.toLowerCase())),
            'Reserved experiments must not ship as CJS, ESM or declarations'
          );
          assert.equal(fs.readFileSync(experiment, 'utf8'), content);
          assert.equal(fs.readFileSync(declaration, 'utf8'), 'declare const value: 1; export = value;\n');
        });
      }
    );
  }

  test(
    'case-sensitive builds retain ordinary ' + folder + ' source directories',
    { skip: process.platform === 'win32' },
    () => {
      fixture((directory, build) => {
        const experiment = path.join(directory, 'src/internal', folder, 'r8-draft.js');

        fs.mkdirSync(path.dirname(experiment), { recursive: true });
        fs.writeFileSync(experiment, "'use strict';\nmodule.exports = 1;\n");
        const result = build();

        assert.ifError(result.error);
        assert.equal(result.status, 0, result.stdout + result.stderr);
        assert.ok(fs.existsSync(path.join(directory, 'package/src/internal', folder, 'r8-draft.js')));
        assert.ok(fs.existsSync(path.join(directory, 'package/esm/internal', folder, 'r8-draft.mjs')));
      });
    }
  );
}
