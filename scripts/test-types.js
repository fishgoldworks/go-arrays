'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { root, packageRoot } = require('./package-layout');
let compiler = require.resolve('typescript/lib/tsc.js');
let directory = packageRoot;
const args = process.argv.slice(2);
const seen = new Set();

while (args.length) {
  const flag = args.shift();

  if (!['--compiler', '--package'].includes(flag) || !args.length || args[0].startsWith('--'))
    throw Error('Expected --compiler or --package and a path');
  if (seen.has(flag)) throw Error('Duplicate option: ' + flag);
  seen.add(flag);
  const value = path.resolve(args.shift());

  if (flag === '--compiler') compiler = value;
  else directory = value;
}

const compilerVersion = execFileSync(process.execPath, [compiler, '--version'], { encoding: 'utf8' }).trim();
const versionMatch = /^Version (\d+)\./.exec(compilerVersion);

if (!versionMatch) throw Error('Unrecognised TypeScript compiler version: ' + compilerVersion);
const compilerMajor = Number(versionMatch[1]);

console.log(compilerVersion);
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-types-'));

try {
  fs.cpSync(directory, path.join(temporary, 'node_modules/go-arrays'), { recursive: true });
  for (const directory of ['types', 'types-exact']) {
    fs.cpSync(path.join(root, 'test', directory), path.join(temporary, directory), { recursive: true });
    const api = require(path.join(temporary, 'node_modules/go-arrays'));
    const importChecks = Object.keys(api)
      .filter((name) => typeof api[name] === 'function')
      .flatMap((name, i) =>
        [name, name + '.js', 'src/' + name, 'src/' + name + '.js'].map(
          (specifier, j) =>
            `import direct${i}_${j}, { ${name} as named${i}_${j} } from 'go-arrays/${specifier}';\nconst check${i}_${j}: typeof A.${name} = named${i}_${j};\nconst same${i}_${j}: typeof direct${i}_${j} = check${i}_${j};\nvoid same${i}_${j};`
        )
      )
      .join('\n');

    fs.writeFileSync(
      path.join(temporary, directory, 'named-subpaths.mts'),
      "import A from 'go-arrays';\n" + importChecks + '\n'
    );
    for (const mode of ['NodeNext', 'Node16', 'Bundler']) {
      const config = JSON.parse(fs.readFileSync(path.join(temporary, 'types/tsconfig.json'), 'utf8'));

      config.compilerOptions.module = mode === 'Bundler' ? 'ESNext' : mode;
      config.compilerOptions.moduleResolution = mode;
      config.compilerOptions.exactOptionalPropertyTypes = directory === 'types-exact';
      config.include = [mode === 'Bundler' ? '*.mts' : '*.cts', '*.mts'];
      const filename = path.join(temporary, directory, 'check.json');

      fs.writeFileSync(filename, JSON.stringify(config));
      execFileSync(process.execPath, [compiler, '-p', filename], { stdio: 'inherit' });
      console.log('PASS ' + mode + ' ' + directory);
    }

    // TypeScript 7 removed Node10 resolution; modern modes above still run in
    // both optional-property configurations. Never classify compiler errors as skips.
    if (compilerMajor >= 7) {
      console.log('SKIP legacy Node ' + directory + ': Node10 resolution was removed in TypeScript 7');
      continue;
    }

    // Reuse the CommonJS assertions for consumers using legacy Node resolution.
    const legacy = path.join(temporary, 'legacy', directory);

    fs.mkdirSync(legacy, { recursive: true });
    for (const file of fs.readdirSync(path.join(temporary, directory))) {
      if (!file.endsWith('.cts')) continue;
      const text = fs
        .readFileSync(path.join(temporary, directory, file), 'utf8')
        .replace(/(from |import )(['"])([^'"]+)\.cjs\2/g, '$1$2$3$2');

      fs.writeFileSync(path.join(legacy, file.replace(/\.cts$/, '.ts')), text);
    }

    const config = JSON.parse(fs.readFileSync(path.join(temporary, 'types/tsconfig.json'), 'utf8'));

    config.compilerOptions.module = 'CommonJS';
    config.compilerOptions.moduleResolution = 'node';
    if (compilerMajor === 6) config.compilerOptions.ignoreDeprecations = '6.0';
    config.compilerOptions.exactOptionalPropertyTypes = directory === 'types-exact';
    config.include = ['*.ts'];
    fs.writeFileSync(path.join(legacy, 'tsconfig.json'), JSON.stringify(config));
    execFileSync(process.execPath, [compiler, '-p', legacy], { stdio: 'inherit' });
    console.log('PASS legacy Node ' + directory);
  }
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
