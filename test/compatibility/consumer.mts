import A, { chunk } from 'go-arrays';
import direct, { chunk as namedDirect } from 'go-arrays/chunk.js';
declare const console: { log(value: string): void };
declare const process: { version: string };
const result: number[][] = chunk([1, 2, 3], 2);

if (JSON.stringify(result) !== '[[1,2],[3]]') throw Error('Typed chunk failed');
const values: number[] = A.removeAt([0, 1, 2], [1]);

if (JSON.stringify(values) !== '[0,2]') throw Error('Typed mutation failed');
if (direct !== chunk || namedDirect !== chunk) throw Error('Typed leaf identity failed');
console.log(process.version + ': compiled TypeScript ESM consumer contracts passed');
