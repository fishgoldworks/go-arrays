import A = require('go-arrays');
import appendLeaf = require('go-arrays/append');
import appendAllLeaf = require('go-arrays/appendAll.js');
import insertLeaf = require('go-arrays/src/insert');
import insertAllLeaf = require('go-arrays/src/insertAll.js');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
type Domain = number[] | (number | string)[];
declare const union: Domain;
declare const disjoint: number[] | string[];
declare const numbers: number[];
declare const heterogeneous: (number | string)[];
declare const tuple: [number, string];

// All overloads return the same destination, not a merged writable element domain.

const appendResult = A.append(union, 1);

type appendAlternatives = Expect<Equal<typeof appendResult, Domain>>;
// @ts-expect-error a returned alias may still be a number[]
appendResult.push('unsafe');
appendResult.push(2);
appendResult.forEach((value) => {
  type ReadValue = Expect<Equal<typeof value, number | string>>;
  if (typeof value === 'number') value.toFixed();
  else value.toUpperCase();
});

const insertResult = A.insert(union, 0, 1);

type insertAlternatives = Expect<Equal<typeof insertResult, Domain>>;
// @ts-expect-error a returned alias may still be a number[]
insertResult.push('unsafe');
insertResult.push(2);
insertResult.forEach((value) => {
  type ReadValue = Expect<Equal<typeof value, number | string>>;
  if (typeof value === 'number') value.toFixed();
  else value.toUpperCase();
});

const appendListResult = A.appendAll(union, [1] as const);

type appendListAlternatives = Expect<Equal<typeof appendListResult, Domain>>;
// @ts-expect-error a returned alias may still be a number[]
appendListResult.push('unsafe');
appendListResult.push(2);
appendListResult.forEach((value) => {
  type ReadValue = Expect<Equal<typeof value, number | string>>;
  if (typeof value === 'number') value.toFixed();
  else value.toUpperCase();
});

const appendScalarResult = A.appendAll(union, 1);

type appendScalarAlternatives = Expect<Equal<typeof appendScalarResult, Domain>>;
// @ts-expect-error a returned alias may still be a number[]
appendScalarResult.push('unsafe');
appendScalarResult.push(2);
appendScalarResult.forEach((value) => {
  type ReadValue = Expect<Equal<typeof value, number | string>>;
  if (typeof value === 'number') value.toFixed();
  else value.toUpperCase();
});

const insertListResult = A.insertAll(union, 0, [1] as const);

type insertListAlternatives = Expect<Equal<typeof insertListResult, Domain>>;
// @ts-expect-error a returned alias may still be a number[]
insertListResult.push('unsafe');
insertListResult.push(2);
insertListResult.forEach((value) => {
  type ReadValue = Expect<Equal<typeof value, number | string>>;
  if (typeof value === 'number') value.toFixed();
  else value.toUpperCase();
});

const insertScalarResult = A.insertAll(union, 0, 1);

type insertScalarAlternatives = Expect<Equal<typeof insertScalarResult, Domain>>;
// @ts-expect-error a returned alias may still be a number[]
insertScalarResult.push('unsafe');
insertScalarResult.push(2);
insertScalarResult.forEach((value) => {
  type ReadValue = Expect<Equal<typeof value, number | string>>;
  if (typeof value === 'number') value.toFixed();
  else value.toUpperCase();
});

// No-op calls on disjoint destinations do not grant permission to write either side.
const appendNoop = A.append(disjoint);
const insertNoop = A.insert(disjoint, 0);
const appendEmpty = A.appendAll(disjoint, []);
const insertEmpty = A.insertAll(disjoint, 0, []);

type AppendNoop = Expect<Equal<typeof appendNoop, number[] | string[]>>;
type InsertNoop = Expect<Equal<typeof insertNoop, number[] | string[]>>;
type AppendEmpty = Expect<Equal<typeof appendEmpty, number[] | string[]>>;
type InsertEmpty = Expect<Equal<typeof insertEmpty, number[] | string[]>>;
// @ts-expect-error no value is writable to both disjoint domains
appendNoop.push(1);
// @ts-expect-error no value is writable to both disjoint domains
insertNoop.push('unsafe');
// @ts-expect-error an empty bulk append cannot widen an alias
appendEmpty.push(1);
// @ts-expect-error an empty bulk insertion cannot widen an alias
insertEmpty.push('unsafe');

// Original inserted-value safeguards must survive the returned-alias correction.
// @ts-expect-error the destination might be a number[]
A.append(union, 'unsafe');
// @ts-expect-error the destination might be a number[]
A.insert(union, 0, 'unsafe');
// @ts-expect-error the destination might be a number[]
A.appendAll(union, ['unsafe']);
// @ts-expect-error the destination might be a number[]
A.insertAll(union, 0, 'unsafe');
const rows: number[][] = [];

// @ts-expect-error a flat list inserts numbers, not number[] values
A.appendAll(rows, [1]);
// @ts-expect-error a flat list inserts numbers, not number[] values
A.insertAll(rows, 0, [1]);
A.appendAll(rows, [[1]]);
A.insertAll(rows, 0, [[1]]);

// Ordinary, explicit-generic, heterogeneous and tuple calls remain usable.
const ordinary = A.append(numbers, 2);
const explicit = A.append<number>(numbers, 2);
const explicitInsert = A.insert<number>(numbers, 0, 2);
const explicitList = A.appendAll<number[]>(numbers, [2]);
const explicitScalar = A.insertAll<number[]>(numbers, 0, 2);

type Ordinary = Expect<Equal<typeof ordinary, number[]>>;
type Explicit = Expect<Equal<typeof explicit, number[]>>;
type ExplicitInsert = Expect<Equal<typeof explicitInsert, number[]>>;
type ExplicitList = Expect<Equal<typeof explicitList, number[]>>;
type ExplicitScalar = Expect<Equal<typeof explicitScalar, number[]>>;
const tupleAppend = A.append(tuple, 1);
const tupleInsert = A.insert(tuple, 0, 'x');
const tupleAppendAll = A.appendAll(tuple, [1]);
const tupleInsertAll = A.insertAll(tuple, 0, 'x');

type TupleAppend = Expect<Equal<typeof tupleAppend, (number | string)[]>>;
type TupleInsert = Expect<Equal<typeof tupleInsert, (number | string)[]>>;
type TupleAppendAll = Expect<Equal<typeof tupleAppendAll, (number | string)[]>>;
type TupleInsertAll = Expect<Equal<typeof tupleInsertAll, (number | string)[]>>;
// @ts-expect-error mutation does not promise the original tuple positions or length
const fixedTuple: [number, string] = tupleAppend;

A.append(heterogeneous, 'valid').push(3);
A.insert(heterogeneous, 0, 3).push('valid');
A.appendAll(heterogeneous, ['valid']).push(3);
A.insertAll(heterogeneous, 0, 'valid').push(3);
const readonlyNumbers: readonly number[] = [1];

// @ts-expect-error readonly arrays are not mutable destinations
A.append(readonlyNumbers, 2);
// @ts-expect-error readonly arrays are not mutable destinations
A.insertAll(readonlyNumbers, 0, [2]);

// Related record alternatives must not become an alias accepting incomplete records.
type Basic = { id: number };
type Named = { id: number; name: string };
declare const records: Basic[] | Named[];
const complete: Named = { id: 1, name: 'Mina' };
const recordAppend = A.append(records, complete);
const recordInsert = A.insert(records, 0, complete);
const recordList = A.appendAll(records, [complete]);
const recordScalar = A.insertAll(records, 0, complete);

type RecordAppend = Expect<Equal<typeof recordAppend, Basic[] | Named[]>>;
type RecordInsert = Expect<Equal<typeof recordInsert, Basic[] | Named[]>>;
type RecordList = Expect<Equal<typeof recordList, Basic[] | Named[]>>;
type RecordScalar = Expect<Equal<typeof recordScalar, Basic[] | Named[]>>;
// @ts-expect-error the array may require the name property
recordAppend.push({ id: 2 });
// @ts-expect-error the array may require the name property
recordInsert.push({ id: 2 });
// @ts-expect-error the array may require the name property
recordList.push({ id: 2 });
// @ts-expect-error the array may require the name property
recordScalar.push({ id: 2 });

// A closure must preserve the same constraints in its inferred returned signature.
export function makeUnionWriter(destination: Domain) {
  return {
    append: (value: number) => A.append(destination, value),
    insert: (value: number) => A.insert(destination, 0, value),
    appendAll: (values: readonly number[]) => A.appendAll(destination, values),
    insertAll: (values: readonly number[]) => A.insertAll(destination, 0, values)
  };
}

const unionWriter = makeUnionWriter(union);

type UnionAppend = Expect<Equal<typeof unionWriter.append, (value: number) => Domain>>;
type UnionInsert = Expect<Equal<typeof unionWriter.insert, (value: number) => Domain>>;
type UnionList = Expect<Equal<typeof unionWriter.appendAll, (values: readonly number[]) => Domain>>;
type UnionInsertList = Expect<Equal<typeof unionWriter.insertAll, (values: readonly number[]) => Domain>>;
// @ts-expect-error wrapping the call in a factory cannot permit a string write
unionWriter.append(1).push('unsafe');

export function makeWriter<T>(destination: T[]) {
  return {
    append: (value: T) => A.append(destination, value),
    insert: (value: T) => A.insert(destination, 0, value),
    appendAll: (values: readonly T[]) => A.appendAll(destination, values),
    insertAll: (values: readonly T[]) => A.insertAll(destination, 0, values)
  };
}

const writer = makeWriter(numbers);

type GenericAppend = Expect<Equal<typeof writer.append, (value: number) => number[]>>;
type GenericInsert = Expect<Equal<typeof writer.insert, (value: number) => number[]>>;
type GenericList = Expect<Equal<typeof writer.appendAll, (values: readonly number[]) => number[]>>;
type GenericInsertList = Expect<Equal<typeof writer.insertAll, (values: readonly number[]) => number[]>>;

// Callable data still receives contextual parameter types and retains returned signatures.
const callbacks: ((value: number) => string)[] = [];
const callbackAppend = A.append(callbacks, (value) => {
  type Parameter = Expect<Equal<typeof value, number>>;

  return value.toFixed();
});
const callbackInsert = A.insert(callbacks, 0, (value) => {
  type Parameter = Expect<Equal<typeof value, number>>;

  return value.toFixed();
});
const callbackList = A.appendAll(callbacks, [
  (value) => {
    type Parameter = Expect<Equal<typeof value, number>>;

    return value.toFixed();
  }
]);
const callbackScalar = A.insertAll(callbacks, 0, (value) => {
  type Parameter = Expect<Equal<typeof value, number>>;

  return value.toFixed();
});

type CallbackAppend = Expect<Equal<typeof callbackAppend, ((value: number) => string)[]>>;
type CallbackInsert = Expect<Equal<typeof callbackInsert, ((value: number) => string)[]>>;
type CallbackList = Expect<Equal<typeof callbackList, ((value: number) => string)[]>>;
type CallbackScalar = Expect<Equal<typeof callbackScalar, ((value: number) => string)[]>>;

// Leaf declarations must expose the same corrected aliases as the root.
const leafAppend = appendLeaf(union, 1);
const leafAppendAll = appendAllLeaf(union, 1);
const leafInsert = insertLeaf(union, 0, 1);
const leafInsertAll = insertAllLeaf(union, 0, [1]);

type LeafAppend = Expect<Equal<typeof leafAppend, Domain>>;
type LeafAppendAll = Expect<Equal<typeof leafAppendAll, Domain>>;
type LeafInsert = Expect<Equal<typeof leafInsert, Domain>>;
type LeafInsertAll = Expect<Equal<typeof leafInsertAll, Domain>>;
