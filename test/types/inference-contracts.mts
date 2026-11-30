import A, { type Callback, type Predicate, type Target, type Targets, flat, partition } from 'go-arrays';
const array = [1, 2];
const callback: Callback<number, string, number[]> = function (value, index, source) {
  const a: number[] = this;
  const b: number[] = source;

  return String(value + index);
};

const predicate: Predicate<number, number[]> = callback;
const target: Target<number, number[]> = predicate;
const targets: Targets<number, number[]> = [target];
const states: ('open' | 'closed')[] = [];

// @ts-expect-error ESM mutation typings do not widen the destination
A.append(states, 'invalid');
declare const depth: 2 | undefined;
// @ts-expect-error optional depth can leave arrays
const values: number[] = flat([[[1]]], depth);
const parts: [number[], string[]] = partition([1, 'x'], (value): value is number => typeof value === 'number');
