import A = require('go-arrays');
import chunk = require('go-arrays/chunk');
declare const console: { log(value: string): void };
declare const process: { version: string };
const result: number[][] = chunk([1, 2, 3], 2);

if (JSON.stringify(result) !== '[[1,2],[3]]') throw Error('Typed chunk failed');
const values: number[] = A.removeAt([0, 1, 2], [1]);

if (JSON.stringify(values) !== '[0,2]') throw Error('Typed mutation failed');
console.log(process.version + ': compiled TypeScript CommonJS consumer contracts passed');
