import A, { chunk } from 'go-arrays';
import direct, { chunk as namedDirect } from 'go-arrays/chunk.js';
declare const console: { log(value: string): void };
declare const process: { version: string };
const result: number[][] = chunk([1, 2, 3], 2);

if (JSON.stringify(result) !== '[[1,2],[3]]') throw Error('Typed chunk failed');
const values: number[] = A.removeAt([0, 1, 2], [1]);

if (JSON.stringify(values) !== '[0,2]') throw Error('Typed mutation failed');
if (direct !== chunk || namedDirect !== chunk) throw Error('Typed leaf identity failed');
const iterableKeys = Object.assign(function () {}, {
  *[Symbol.iterator]() {
    yield 1;
  }
});
const callableIncluded: number[] = A.includeBy([1, 2], iterableKeys, (value) => value);
const callableExcluded: number[] = A.excludeBy([1, 2], iterableKeys, (value) => value);

if (JSON.stringify(callableIncluded) !== '[1]' || JSON.stringify(callableExcluded) !== '[2]') {
  throw Error('Typed callable iterable keys failed');
}

const hiddenArray: ArrayLike<number> = [42];
const concatenated: (number | ArrayLike<number>)[] = A.concat([], hiddenArray);

if (concatenated[0] !== 42) throw Error('Typed structural concat failed');
const mixedValues: (number | string)[] = [1, 'two'];
const halves: [number[], string[]] = A.partition(
  mixedValues,
  function (this: typeof mixedValues, value, index, original): value is number {
    if (this !== mixedValues || original !== mixedValues || original[index] !== value) {
      throw Error('Typed guard receiver or arguments changed');
    }

    return typeof value === 'number';
  }
);

if (JSON.stringify(halves) !== '[[1],["two"]]') throw Error('Typed partition branches failed');
const dictionaryKey = Symbol('record');
const dictionary: Record<symbol, { x: number; y: string }>[] = [{}];

A.setEach(dictionary, [dictionaryKey], { x: 1, y: 'ready' });
const dictionaryValues: (string | undefined)[] = A.getEach(dictionary, [dictionaryKey, 'y']);

if (dictionaryValues[0] !== 'ready') throw Error('Typed dictionary initialization failed');

console.log(process.version + ': compiled TypeScript ESM consumer contracts passed');
