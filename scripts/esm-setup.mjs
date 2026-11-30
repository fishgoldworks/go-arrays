// Test-only preload: the same regression suite exercises the native ESM graph.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = process.env.ARRAYS_TEST_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../package');
const arrays = (await import(pathToFileURL(path.join(root, 'index.mjs')).href)).default;

globalThis[Symbol.for('go-arrays.test.esm')] = arrays;
