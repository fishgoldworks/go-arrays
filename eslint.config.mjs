import js from '@eslint/js';
import globals from 'globals';
import ts from 'typescript-eslint';
import temporaryDirectories from './scripts/lib/temporary-directories.js';
import { readabilityPlugins, readabilityRules } from './scripts/readability.mjs';
export default [
  {
    ignores: [
      ...temporaryDirectories.temporaryDirectoryPatterns(),
      'node_modules/**',
      'package/**',
      'artifacts/**',
      'dist/**',
      '.go-arrays-build-*/**'
    ]
  },
  {
    ...js.configs.recommended,
    files: ['**/*.{js,cjs,mjs}'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'commonjs', globals: globals.node },
    rules: {
      ...js.configs.recommended.rules,
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }]
    }
  },
  { files: ['**/*.mjs'], languageOptions: { sourceType: 'module' } },
  ...ts.configs.recommended.map((config) => ({ ...config, files: ['**/*.{ts,mts,cts}'] })),
  {
    files: ['**/*.{ts,mts,cts}'],
    languageOptions: { globals: globals.node },
    rules: { '@typescript-eslint/no-require-imports': ['error', { allowAsImport: true }] }
  },
  {
    name: 'go-arrays/readability',
    files: ['**/*.{js,cjs,mjs,ts,cts,mts}'],
    plugins: readabilityPlugins,
    rules: {
      ...readabilityRules,
      'no-restricted-syntax': [
        'error',
        { selector: 'IfStatement > ReturnStatement', message: 'Put conditional returns inside braced blocks.' }
      ]
    }
  },
  // This byte-identical canonical checker has an external owner; retain correctness lint.
  {
    files: ['scripts/lib/check-library-readme.cjs'],
    rules: {
      'jsdoc/lines-before-block': 'off',
      '@stylistic/padding-line-between-statements': 'off',
      'no-restricted-syntax': 'off'
    }
  },
  { files: ['index.d.ts'], rules: { '@typescript-eslint/no-unsafe-function-type': 'off' } },
  { files: ['src/internal/literal.js'], languageOptions: { globals: { self: 'readonly' } } },
  { files: ['test/**/*.js'], rules: { 'no-sparse-arrays': 'off' } },
  {
    files: ['test/types/**', 'test/types-exact/**'],
    rules: { '@typescript-eslint/no-unused-vars': 'off', '@typescript-eslint/no-this-alias': 'off' }
  }
];
