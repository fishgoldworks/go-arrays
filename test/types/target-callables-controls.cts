import A = require('go-arrays');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
const objects: object[] = [{ id: 1 }];
const scalar = {};

function predicate(this: ArrayLike<object>, value: object, index: number, original: ArrayLike<object>) {
  return original === this && index >= 0;
}

const objectsPredicate = function (this: object[], value: object, index: number, original: object[]) {
  return original === this && index >= 0;
};

const values = [1, 'x'];

function isNumber(value: string | number): value is number {
  return typeof value === 'number';
}

const find = A.find(values, isNumber);
const last = A.findLast(values, isNumber);
const all = A.findAll(values, isNumber);
const search = A.search(values, isNumber);
const searchLast = A.searchLast(values, isNumber);
const searchAll = A.searchAll(values, isNumber);

type Find = Expect<Equal<typeof find, number | undefined>>;
type Last = Expect<Equal<typeof last, number | undefined>>;
type All = Expect<Equal<typeof all, number[]>>;
type Search = Expect<Equal<typeof search, A.Match<number> | undefined>>;
type SearchLast = Expect<Equal<typeof searchLast, A.Match<number> | undefined>>;
type SearchAll = Expect<Equal<typeof searchAll, A.Match<number>[]>>;
A.find<object>(objects, predicate);
A.findLast<object>(objects, scalar);
A.findIndex<object>(objects, predicate);
A.findLastIndex<object>(objects, scalar);
A.findAll<object>(objects, [predicate, scalar]);
A.findAllIndexes<object>(objects, [predicate, scalar]);
A.count<object>(objects, predicate);
A.search<object>(objects, predicate);
A.searchLast<object>(objects, predicate);
A.searchAll<object>(objects, [predicate, scalar]);
A.remove<object>(objects, objectsPredicate);
A.removeLast<object>(objects, scalar);
A.removeAll<object>(objects, [objectsPredicate, scalar]);
A.retainAll<object>(objects, [objectsPredicate, scalar]);
A.replace<object>(objects, objectsPredicate, scalar);
A.replaceLast<object>(objects, scalar, scalar);
A.replaceAll<object>(objects, [objectsPredicate, scalar], scalar);
A.find(objects, (value) => value === scalar);
A.findAll(objects, [(value) => value === scalar, scalar]);
A.remove(objects, (value, index, original) => original[index] === value);
A.removeAll(objects, [(value, index, original) => original[index] === value]);
A.replace(
  objects,
  (value) => value === scalar,
  (value, index, original) => original[index] || value
);
A.replaceAll(objects, [(value) => value === scalar], (value, index, original) => original[index] || value);
const functions = [(value: number) => value.toFixed()];

A.find(functions, A.literal(functions[0]!));
A.findAll(functions, [A.literal(functions[0]!)]);
A.remove(functions, A.literal(functions[0]!));
A.removeAll(functions, [A.literal(functions[0]!)]);
A.replace(
  functions,
  A.literal(functions[0]!),
  A.literal((value: number) => String(value))
);
const arrays = [[1], [2]];

A.findAll(arrays, [[1], [2]]);
A.find(arrays, [1]);
const numbers: number[] = [1, 2];

A.find(numbers, function (value, index, original) {
  const receiver: ArrayLike<number> = this;

  return value > 0;
});
A.remove(numbers, function (value, index, original) {
  const receiver: number[] = this;

  return value > 0;
});
A.replace(
  numbers,
  function (value, index, original) {
    const receiver: number[] = this;

    return value > 0;
  },
  (value) => value + 1
);
const overloaded: { (value: unknown): boolean; (value: object): boolean } = (value) => Boolean(value);

A.remove(objects, overloaded);
function genericPredicate<T>(value: T) {
  return Boolean(value);
}

A.find(objects, genericPredicate);
A.remove(objects, genericPredicate);
function createRemover<T>(input: T[]) {
  return (target: A.Target<T, T[]>) => A.remove(input, target);
}

function retainGeneric<T>(input: T[], target: A.Targets<T, T[]>) {
  return A.retainAll(input, target);
}

function findGeneric<T>(input: ArrayLike<T>, target: A.Target<T>) {
  return A.find(input, target);
}

function findAllGeneric<T>(input: ArrayLike<T>, target: A.Targets<T>) {
  return A.findAll(input, target);
}

function replaceGeneric<T>(input: T[], target: A.Target<T, T[]>, replacement: A.Literal<T>) {
  return A.replace(input, target, replacement);
}

function removeExact<T, Input extends T[]>(input: Input, target: A.Target<T, Input>) {
  return A.remove(input, target);
}

function retainExact<T, Input extends T[]>(input: Input, target: A.Targets<T, Input>) {
  return A.retainAll(input, target);
}
