import A, { append, find, search, map, unique, type Match } from 'go-arrays';
import removeAt from 'go-arrays/removeAt';
import copy from 'go-arrays/src/copy.js';
const values = [1, 2];
const a: number[] = append(values, 3);
const b: number | undefined = find(values, (n) => n > 0);
const c: Match<number> | undefined = search(values, 1);
const d: string[] = map(values, (n) => String(n));
const e: number[] = removeAt(values, [0]);
const f: number[] = copy(values);
const g: number[] = unique(values);

A.contains(values, 1);
// @ts-expect-error ESM exports retain the mutable-array contract
append([1, 2] as const, 'wrong');
