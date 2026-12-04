'use strict';

const { spawnSync } = require('node:child_process');

function testEnvironment(source = process.env) {
  const env = { ...source };

  // A parent test worker must not turn an independent gate into a skipped nested run.
  for (const key of Object.keys(env)) {
    const name = process.platform === 'win32' ? key.toUpperCase() : key;

    if (name === 'NODE_TEST_CONTEXT') delete env[key];
  }

  return env;
}

function runNodeTests(args, options = {}) {
  return spawnSync(process.execPath, ['--test', ...args], { ...options, env: testEnvironment(options.env) });
}

module.exports = { runNodeTests, testEnvironment };
if (require.main === module) {
  const result = runNodeTests(process.argv.slice(2), { stdio: 'inherit' });

  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
