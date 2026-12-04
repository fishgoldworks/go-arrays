'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { isTemporaryDirectory } = require('./lib/temporary-directories');
const root = path.join(__dirname, '..');
let count = 0;

function check(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (['node_modules', '.git', 'coverage'].includes(entry.name) || isTemporaryDirectory(entry.name)) continue;
    const file = path.join(directory, entry.name);

    if (entry.isDirectory()) check(file);
    else if (/\.(?:js|cjs|mjs)$/.test(entry.name)) {
      const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });

      if (result.error) throw result.error;
      if (result.status !== 0) throw new Error(result.stderr || `Syntax check failed: ${file}`);
      count++;
    }
  }
}

check(root);
console.log(`Syntax checked ${count} JavaScript files.`);
