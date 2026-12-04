'use strict';

function isTemporaryDirectory(name) {
  const normalized = process.platform === 'win32' ? name.toLowerCase() : name;

  return normalized === 'temp' || normalized === '.tmp';
}

function temporaryDirectoryPatterns() {
  return [
    '**/temp/**',
    '**/.tmp/**',
    ...(process.platform === 'win32' ? ['**/[Tt][Ee][Mm][Pp]/**', '**/.[Tt][Mm][Pp]/**'] : [])
  ];
}

module.exports = { isTemporaryDirectory, temporaryDirectoryPatterns };
