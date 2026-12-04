import A = require('go-arrays');
import removeLeaf = require('go-arrays/remove');
import retainRangeLeaf = require('go-arrays/retainRange');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
type State = 'open' | 'closed';
const states: State[] = ['open', 'closed'];
const numbers: number[] = [1, 2];

// Neither a literal nor a callback annotation may widen the destination.
// @ts-expect-error an invalid target cannot widen the returned array alias
A.remove(states, 'invalid');
A.remove(states, function (value: string, index, array) {
  type Value = Expect<Equal<typeof value, string>>;
  type Input = Expect<Equal<typeof array, State[]>>;
  // @ts-expect-error callbacks see the destination domain, not the annotation's wider domain
  array.push('invalid');
  // @ts-expect-error the receiver must not be widened either
  this.push('invalid');

  return value === 'open' && index === 0;
});
const removeResult = A.remove(states, (value: string) => value === 'open');

type removeExact = Expect<Equal<typeof removeResult, State[]>>;
// @ts-expect-error the returned alias cannot introduce an invalid state
removeResult.push('invalid');
A.remove<number>(numbers, 1);

// Neither a literal nor a callback annotation may widen the destination.
// @ts-expect-error an invalid target cannot widen the returned array alias
A.removeLast(states, 'invalid');
A.removeLast(states, function (value: string, index, array) {
  type Value = Expect<Equal<typeof value, string>>;
  type Input = Expect<Equal<typeof array, State[]>>;
  // @ts-expect-error callbacks see the destination domain, not the annotation's wider domain
  array.push('invalid');
  // @ts-expect-error the receiver must not be widened either
  this.push('invalid');

  return value === 'open' && index === 0;
});
const removeLastResult = A.removeLast(states, (value: string) => value === 'open');

type removeLastExact = Expect<Equal<typeof removeLastResult, State[]>>;
// @ts-expect-error the returned alias cannot introduce an invalid state
removeLastResult.push('invalid');
A.removeLast<number>(numbers, 1);

// Neither a literal nor a callback annotation may widen the destination.
// @ts-expect-error an invalid target cannot widen the returned array alias
A.removeAll(states, 'invalid');
A.removeAll(states, function (value: string, index, array) {
  type Value = Expect<Equal<typeof value, string>>;
  type Input = Expect<Equal<typeof array, State[]>>;
  // @ts-expect-error callbacks see the destination domain, not the annotation's wider domain
  array.push('invalid');
  // @ts-expect-error the receiver must not be widened either
  this.push('invalid');

  return value === 'open' && index === 0;
});
const removeAllResult = A.removeAll(states, (value: string) => value === 'open');

type removeAllExact = Expect<Equal<typeof removeAllResult, State[]>>;
// @ts-expect-error the returned alias cannot introduce an invalid state
removeAllResult.push('invalid');
A.removeAll<number>(numbers, 1);

// Neither a literal nor a callback annotation may widen the destination.
// @ts-expect-error an invalid target cannot widen the returned array alias
A.retainAll(states, 'invalid');
A.retainAll(states, function (value: string, index, array) {
  type Value = Expect<Equal<typeof value, string>>;
  type Input = Expect<Equal<typeof array, State[]>>;
  // @ts-expect-error callbacks see the destination domain, not the annotation's wider domain
  array.push('invalid');
  // @ts-expect-error the receiver must not be widened either
  this.push('invalid');

  return value === 'open' && index === 0;
});
const retainAllResult = A.retainAll(states, (value: string) => value === 'open');

type retainAllExact = Expect<Equal<typeof retainAllResult, State[]>>;
// @ts-expect-error the returned alias cannot introduce an invalid state
retainAllResult.push('invalid');
A.retainAll<number>(numbers, 1);

function unionDestination(input: number[] | (number | string)[]) {
  const removeResult = A.remove(input, function (value, index, array) {
    type Value = Expect<Equal<typeof value, number | string>>;
    type Input = Expect<Equal<typeof array, number[] | (number | string)[]>>;
    array.push(1);
    // @ts-expect-error a string is unsafe for the narrower possible destination
    array.push('unsafe');
    // @ts-expect-error the receiver retains the union's common writable domain
    this.push('unsafe');

    return index === 0;
  });

  type removeUnion = Expect<Equal<typeof removeResult, number[] | (number | string)[]>>;
  // @ts-expect-error cannot widen through the returned alias
  removeResult.push('unsafe');
  removeResult.push(1);
  const removeLastResult = A.removeLast(input, function (value, index, array) {
    type Value = Expect<Equal<typeof value, number | string>>;
    type Input = Expect<Equal<typeof array, number[] | (number | string)[]>>;
    array.push(1);
    // @ts-expect-error a string is unsafe for the narrower possible destination
    array.push('unsafe');
    // @ts-expect-error the receiver retains the union's common writable domain
    this.push('unsafe');

    return index === 0;
  });

  type removeLastUnion = Expect<Equal<typeof removeLastResult, number[] | (number | string)[]>>;
  // @ts-expect-error cannot widen through the returned alias
  removeLastResult.push('unsafe');
  removeLastResult.push(1);
  const removeAllResult = A.removeAll(input, function (value, index, array) {
    type Value = Expect<Equal<typeof value, number | string>>;
    type Input = Expect<Equal<typeof array, number[] | (number | string)[]>>;
    array.push(1);
    // @ts-expect-error a string is unsafe for the narrower possible destination
    array.push('unsafe');
    // @ts-expect-error the receiver retains the union's common writable domain
    this.push('unsafe');

    return index === 0;
  });

  type removeAllUnion = Expect<Equal<typeof removeAllResult, number[] | (number | string)[]>>;
  // @ts-expect-error cannot widen through the returned alias
  removeAllResult.push('unsafe');
  removeAllResult.push(1);
  const retainAllResult = A.retainAll(input, function (value, index, array) {
    type Value = Expect<Equal<typeof value, number | string>>;
    type Input = Expect<Equal<typeof array, number[] | (number | string)[]>>;
    array.push(1);
    // @ts-expect-error a string is unsafe for the narrower possible destination
    array.push('unsafe');
    // @ts-expect-error the receiver retains the union's common writable domain
    this.push('unsafe');

    return index === 0;
  });

  type retainAllUnion = Expect<Equal<typeof retainAllResult, number[] | (number | string)[]>>;
  // @ts-expect-error cannot widen through the returned alias
  retainAllResult.push('unsafe');
  retainAllResult.push(1);
  const removeAtResult = A.removeAt(input, [0]);

  type removeAtUnion = Expect<Equal<typeof removeAtResult, number[] | (number | string)[]>>;
  // @ts-expect-error range/index operations also return the same mutable alias
  removeAtResult.push('unsafe');
  removeAtResult.push(1);
  const removeRangeResult = A.removeRange(input, 0, 1);

  type removeRangeUnion = Expect<Equal<typeof removeRangeResult, number[] | (number | string)[]>>;
  // @ts-expect-error range/index operations also return the same mutable alias
  removeRangeResult.push('unsafe');
  removeRangeResult.push(1);
  const retainRangeResult = A.retainRange(input, 0, 1);

  type retainRangeUnion = Expect<Equal<typeof retainRangeResult, number[] | (number | string)[]>>;
  // @ts-expect-error range/index operations also return the same mutable alias
  retainRangeResult.push('unsafe');
  retainRangeResult.push(1);
}

// A heterogeneous array is not a union of alternative arrays.
const mixed: (number | string)[] = [1, 'a'];

A.remove(mixed, 'a').push('b');
A.retainAll(mixed, [1, 'a']).push('b');
// Mutable tuples lose fixed length; removal must never promise a tuple survives.
const tuple: [number, string] = [1, 'a'];
const shortened = A.removeAt(tuple, [0]);

type TupleResult = Expect<Equal<typeof shortened, (number | string)[]>>;
const raw = [1, 2];
const noIndexes = A.removeAt(raw);
const oneIndex = A.removeAt(raw, 0);

type NoIndexes = Expect<Equal<typeof noIndexes, number[]>>;
type OneIndex = Expect<Equal<typeof oneIndex, number[]>>;
A.removeAt<number>(numbers, [0]);
A.removeRange<number>(numbers, 0, 1);
A.retainRange<number>(numbers, 0, 1);

const fn = (value: number) => value + 1;
const functions = [fn];
const literalResult = A.remove(functions, A.literal(fn));

type CallableResult = Expect<Equal<typeof literalResult, ((value: number) => number)[]>>;
const arrays = [[1], [2]];

A.remove(arrays, arrays[0]!);
A.removeAll(arrays, A.literal(arrays[0]!));
A.retainAll(arrays, [arrays[0]!]);
// @ts-expect-error an all-target array is alternatives, not one array-valued match
A.removeAll(arrays, [1]);

function remover<T>(input: T[]) {
  return (target: A.Target<T, T[]>) => A.remove(input, target);
}

const removeNumber = remover(numbers);

type Factory = Expect<Equal<typeof removeNumber, (target: A.Target<number, number[]>) => number[]>>;
function retainGeneric<T>(input: T[], target: A.Targets<T, T[]>) {
  const result: T[] = A.retainAll(input, target);

  return result;
}

const leafResult = removeLeaf(numbers, 1);
const rangeResult = retainRangeLeaf(numbers, 0, 1);

type Leaf = Expect<Equal<typeof leafResult, number[]>>;
type RangeLeaf = Expect<Equal<typeof rangeResult, number[]>>;
// @ts-expect-error indices must be numbers
A.removeAt(numbers, ['0']);
// @ts-expect-error input must be an actual mutable array
A.retainRange(new Uint8Array([1]), 0, 1);
const readonlyInput = [1, 2] as const;

// @ts-expect-error an existing readonly array cannot be a removal target
A.remove(readonlyInput, 1);
