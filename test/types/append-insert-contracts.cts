import A = require('go-arrays');
import appendLeaf = require('go-arrays/append');
import insertAllLeaf = require('go-arrays/insertAll');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

const numbers: number[] = [];
const direct = A.append(numbers, 1, 2);
const directInsert = A.insert(numbers, 0, 3);
const bulk = A.appendAll(numbers, [1, 2] as const);
const bulkInsert = A.insertAll(numbers, 0, [1, 2] as const);

type Direct = Expect<Equal<typeof direct, number[]>>;
type DirectInsert = Expect<Equal<typeof directInsert, number[]>>;
type Bulk = Expect<Equal<typeof bulk, number[]>>;
type BulkInsert = Expect<Equal<typeof bulkInsert, number[]>>;
A.append<number>(numbers, 1);
A.insert<number>(numbers, 0, 1);
A.appendAll<number[]>(numbers, 1);
A.insertAll<number[]>(numbers, 0, 1);
A.appendAll(numbers, []);
A.insertAll(numbers, 0, []);

function unionDestination(destination: number[] | string[]) {
  // @ts-expect-error number is not valid for every possible destination
  A.appendAll(destination, [1]);
  // @ts-expect-error string is not valid for every possible destination
  A.insertAll(destination, 0, 'x');
  A.appendAll(destination, []);
  A.insertAll(destination, 0, []);
}

function overlappingDestination(destination: number[] | (number | string)[]) {
  // @ts-expect-error the destination might be a number[]
  A.append(destination, 'x');
  // @ts-expect-error the destination might be a number[]
  A.insert(destination, 0, 'x');
  // @ts-expect-error the destination might be a number[]
  A.appendAll(destination, ['x']);
  // @ts-expect-error the destination might be a number[]
  A.insertAll(destination, 0, ['x']);
  A.append(destination, 1);
  A.insert(destination, 0, 1);
  A.appendAll(destination, [1]);
  A.insertAll(destination, 0, [1]);
}

function commonRecord(destination: { id: number }[] | { id: number; name: string }[]) {
  const value = { id: 1, name: 'Mina' };

  A.append(destination, value);
  A.insert(destination, 0, value);
  A.appendAll(destination, [value]);
  A.insertAll(destination, 0, [value]);
  // @ts-expect-error a narrower destination requires name
  A.appendAll(destination, [{ id: 1 }]);
  // @ts-expect-error a narrower destination requires name
  A.insertAll(destination, 0, { id: 1 });
}

function hiddenArray(value: ArrayLike<number>) {
  const rows: ArrayLike<number>[] = [];

  // @ts-expect-error value may be a number[] and would then insert numbers
  A.appendAll(rows, value);
  // @ts-expect-error value may be a number[] and would then insert numbers
  A.insertAll(rows, 0, value);
  A.append(rows, value);
  A.insert(rows, 0, value);
  A.appendAll(rows, [value]);
  A.insertAll(rows, 0, [value]);
  rows.forEach((row) => {
    const length: number = row.length;

    length.toFixed();
  });

  return rows;
}

type HiddenArray = Expect<Equal<ReturnType<typeof hiddenArray>, ArrayLike<number>[]>>;
function objectsAndLists(value: object, maybeList: number[] | { id: number }) {
  const output: object[] = [];

  // @ts-expect-error a primitive list must not be accepted as one object
  A.appendAll(output, [1, 2]);
  // @ts-expect-error a primitive list must not be accepted as one object
  A.insertAll(output, 0, [1, 2]);
  // @ts-expect-error a broad object might be an array of incompatible elements
  A.appendAll(output, value);
  // @ts-expect-error all members of a mixed scalar/list union must be safe
  A.insertAll(output, 0, maybeList);
  A.appendAll(output, [{ id: 1 }]);
  A.insertAll(output, 0, { id: 1 });
  A.append(output, value);
  A.insert(output, 0, value);
}

function safeUnion(value: readonly number[] | string) {
  const output: (number | string)[] = [];

  return A.appendAll(output, value);
}

type SafeUnion = Expect<Equal<ReturnType<typeof safeUnion>, (number | string)[]>>;

const rows: number[][] = [];

// @ts-expect-error a flat number list does not insert number[] elements
A.appendAll(rows, [1]);
// @ts-expect-error a flat number list does not insert number[] elements
A.insertAll(rows, 0, [1]);
A.appendAll(rows, [[1]]);
A.insertAll(rows, 0, [[1]]);
A.append(rows, [1]);
A.insert(rows, 0, [1]);
const readonlyRows: (readonly number[])[] = [];

A.appendAll(readonlyRows, [[1, 2] as const]);
const typed = new Uint8Array([1]);
const typedRows: Uint8Array[] = [];

// @ts-expect-error structural array-like data requires explicit element intent
A.appendAll(typedRows, typed);
// @ts-expect-error structural array-like data requires explicit element intent
A.insertAll(typedRows, 0, typed);
A.append(typedRows, typed);
A.insert(typedRows, 0, typed);
A.appendAll(typedRows, [typed]);
A.insertAll(typedRows, 0, [typed]);
const records: { id: number }[] = [];

A.appendAll(records, { id: 1 });
A.insertAll(records, 0, { id: 1 });
const sets: Set<number>[] = [];

A.appendAll(sets, new Set([1]));
A.insertAll(sets, 0, new Set([1]));
const acceptingExpansion: (ArrayLike<number> | number)[] = [];

A.appendAll(acceptingExpansion, [1] as ArrayLike<number>);
A.insertAll(acceptingExpansion, 0, [1] as ArrayLike<number>);
const unknowns: unknown[] = [];

declare const unknownValue: unknown;
A.appendAll(unknowns, unknownValue);
A.insertAll(unknowns, 0, unknownValue);

const functions: ((value: number) => string)[] = [];

A.append(functions, (value) => {
  type Input = Expect<Equal<typeof value, number>>;

  return value.toFixed();
});
A.insert(functions, 0, (value) => {
  type Input = Expect<Equal<typeof value, number>>;

  return value.toFixed();
});
A.appendAll(functions, (value) => {
  type Input = Expect<Equal<typeof value, number>>;

  return value.toFixed();
});
A.insertAll(functions, 0, (value) => {
  type Input = Expect<Equal<typeof value, number>>;

  return value.toFixed();
});
A.appendAll(functions, [
  (value) => {
    type Input = Expect<Equal<typeof value, number>>;

    return value.toFixed();
  }
]);
A.insertAll(functions, 0, [
  (value) => {
    type Input = Expect<Equal<typeof value, number>>;

    return value.toFixed();
  }
]);
// @ts-expect-error wrong function result must not widen the destination
A.appendAll(functions, (value) => value);
// @ts-expect-error wrong function result must not widen the destination
A.insertAll(functions, 0, [(value) => value]);
const returnsArrays: (() => number[])[] = [];

A.appendAll(returnsArrays, () => [1]);
A.insertAll(returnsArrays, 0, [() => [1]]);
function makeWriter<T>(array: T[]) {
  return {
    append: (value: T) => A.append(array, value),
    insert: (index: number, value: T) => A.insert(array, index, value),
    appendAll: (values: readonly T[]) => A.appendAll(array, values),
    insertAll: (index: number, values: readonly T[]) => A.insertAll(array, index, values)
  };
}

const writer = makeWriter<number>(numbers);

type AppendFactory = Expect<Equal<typeof writer.append, (value: number) => number[]>>;
type InsertFactory = Expect<Equal<typeof writer.insert, (index: number, value: number) => number[]>>;
type BulkFactory = Expect<Equal<typeof writer.appendAll, (values: readonly number[]) => number[]>>;
type BulkInsertFactory = Expect<Equal<typeof writer.insertAll, (index: number, values: readonly number[]) => number[]>>;
const leafResult = appendLeaf(numbers, 2);
const bulkLeafResult = insertAllLeaf(numbers, 0, [2]);

type LeafResult = Expect<Equal<typeof leafResult, number[]>>;
type BulkLeafResult = Expect<Equal<typeof bulkLeafResult, number[]>>;
// @ts-expect-error readonly collection cannot be mutated
A.appendAll([1] as const, [2]);
// @ts-expect-error actual arrays, not typed arrays, are mutation targets
A.insertAll(typed, 0, [1]);
// @ts-expect-error invalid source value cannot widen destination
A.appendAll(numbers, ['x']);
// @ts-expect-error numeric insertion boundaries do not accept strings
A.insertAll(numbers, '0', [1]);
export { makeWriter, safeUnion, hiddenArray, unionDestination, overlappingDestination, commonRecord, objectsAndLists };

function indexedCallable(value: ((input: number) => string) & ArrayLike<number>) {
  const output: (typeof value)[] = [];

  A.appendAll(output, value);
  A.insertAll(output, 0, value);

  return output;
}

type IndexedCallable = Expect<
  Equal<ReturnType<typeof indexedCallable>, (((input: number) => string) & ArrayLike<number>)[]>
>;
class Item {
  id = 1;
}
const constructors: (typeof Item)[] = [];

A.appendAll(constructors, Item);
A.insertAll(constructors, 0, Item);
