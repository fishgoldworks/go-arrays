'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { root, packageRoot } = require('./package-layout');

// The verifier already owns its build; validate and pack those exact bytes.
function packExisting() {
  if (!process.env.npm_execpath) throw Error('Run npm run pack:package');
  fs.mkdirSync(path.join(root, 'artifacts'), { recursive: true });
  execFileSync(process.execPath, [path.join(__dirname, 'test-artifacts.js')], { cwd: root, stdio: 'inherit' });
  execFileSync(
    process.execPath,
    [process.env.npm_execpath, 'pack', '--ignore-scripts', '--pack-destination', path.join(root, 'artifacts')],
    { cwd: packageRoot, stdio: 'inherit' }
  );
}

module.exports = { packExisting };
if (require.main === module) {
  if (process.argv.length > 2) throw new Error('Usage: npm run pack:package');
  if (!process.env.npm_execpath) throw Error('Run npm run pack:package');
  execFileSync(process.execPath, [path.join(__dirname, 'build.js')], { cwd: root, stdio: 'inherit' });
  packExisting();
}
