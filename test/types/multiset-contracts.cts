import A = require('go-arrays');
import union = require('go-arrays/union');
import intersect = require('go-arrays/src/intersect.js');
import diff = require('go-arrays/diff.js');

type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

const empty = A.union();
const none = A.intersect();
const absent = A.diff();

type Empty = Expect<Equal<typeof empty, unknown[]>>;
type None = Expect<Equal<typeof none, unknown[]>>;
type Absent = Expect<Equal<typeof absent, unknown[]>>;
const readonly = [1, 2] as const;
const joined = union(readonly, [2] as const);
const common = intersect(readonly, readonly);
const difference = diff(readonly, [2] as const);

type Joined = Expect<Equal<typeof joined, (1 | 2)[]>>;
type Common = Expect<Equal<typeof common, (1 | 2)[]>>;
type Difference = Expect<Equal<typeof difference, (1 | 2)[]>>;
joined.push(1); // New mutable result, even when the input is readonly.
const text = A.union('ab', 'bc');
const typed = A.intersect(new Uint8Array([1, 2]), [2]);
const arrayLike: ArrayLike<number> = { 0: 1, length: 1 };
const record = A.diff(arrayLike, [1]);

type Text = Expect<Equal<typeof text, string[]>>;
type Typed = Expect<Equal<typeof typed, number[]>>;
type RecordResult = Expect<Equal<typeof record, number[]>>;
const mixed = A.union<number | string>([1], ['one']);

type Mixed = Expect<Equal<typeof mixed, (number | string)[]>>;
const nullable = A.diff<number | undefined>([undefined, 1], [1]);

type Nullable = Expect<Equal<typeof nullable, (number | undefined)[]>>;
const value = { id: 1 };
const records = A.intersect([value], [value]);

type Records = Expect<Equal<typeof records, { id: number }[]>>;
const nested = A.union([[1]], [[2]]);

type Nested = Expect<Equal<typeof nested, number[][]>>;
const fn = (value: number): string => value.toFixed();
const functions = A.diff([fn, fn], [fn]);

type Functions = Expect<Equal<typeof functions, ((value: number) => string)[]>>;
const mapped = functions.map((callback) => {
  const result: string = callback(1);

  // @ts-expect-error literal function elements retain their own argument signatures
  callback('one');

  return result;
});

type Mapped = Expect<Equal<typeof mapped, string[]>>;
const key = Symbol('key');
const symbols = A.union([key], [key]);

type Symbols = Expect<Equal<typeof symbols, symbol[]>>;

function selectCommon<T>(first: ArrayLike<T>) {
  return (...others: ArrayLike<T>[]) => intersect(first, ...others);
}

const select = selectCommon([1, 2]);

type Select = Expect<Equal<typeof select, (...others: ArrayLike<number>[]) => number[]>>;
function subtract<T>(first: ArrayLike<T>, ...rest: ArrayLike<T>[]) {
  return diff<T>(first, ...rest);
}

const generic = subtract([1, 2], [1]);

type Generic = Expect<Equal<typeof generic, number[]>>;
function freshResult(input: number[] | (number | string)[]) {
  const result = A.union(input);

  result.push('allowed in a fresh result, not a destination alias');

  return result;
}

type Fresh = Expect<Equal<ReturnType<typeof freshResult>, (number | string)[]>>;
const formatted = record.map((value) => {
  // @ts-expect-error numeric output remains numeric inside callback bodies
  value.toUpperCase();

  return value.toFixed();
});

type Formatted = Expect<Equal<typeof formatted, string[]>>;

// @ts-expect-error null is not an array-like collection
A.union(null);
// @ts-expect-error a Set is iterable but is not array-like
A.intersect(new Set([1]));
// @ts-expect-error predicates are not collection arguments
A.diff([1], (value: number) => value > 0);
// @ts-expect-error the second argument must be a collection, not a scalar
A.union([1], 1);
// @ts-expect-error outputs are mutable arrays, not a count
const count: number = A.intersect([1], [1]);

// @ts-expect-error explicit generics do not admit incompatible elements
A.diff<number>([1], ['one']);
