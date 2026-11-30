import A, { type Equality } from 'go-arrays';
import unique from 'go-arrays/unique';
import leaf from 'go-arrays/src/unique.js';

type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
const data = [{ id: 1 }, { id: 2 }];
const records = A.unique(data, function (left, right) {
  type Left = Expect<Equal<typeof left, { id: number }>>;
  type Right = Expect<Equal<typeof right, { id: number }>>;
  type Receiver = Expect<Equal<typeof this, undefined>>;
  // @ts-expect-error elements are not numbers
  left.toFixed();
  // @ts-expect-error comparison has no collection receiver
  this.push(left);

  return left.id === right.id;
});

type Records = Expect<Equal<typeof records, { id: number }[]>>;
const numbers = unique([1, 1, 2]);

type Numbers = Expect<Equal<typeof numbers, number[]>>;
const readonly = [1, 2] as const;
const literals = A.unique(readonly);

type Literals = Expect<Equal<typeof literals, (1 | 2)[]>>;
const noValues = A.unique([]);

type NoValues = Expect<Equal<typeof noValues, never[]>>;
const explicit = A.unique<number | string>([1, 'x']);

type Explicit = Expect<Equal<typeof explicit, (number | string)[]>>;
const typed = A.unique(new Uint8Array([1, 2]));

type Typed = Expect<Equal<typeof typed, number[]>>;
const record = A.unique({ 0: 1, 1: 2, length: 2 });

type NumericRecord = Expect<Equal<typeof record, number[]>>;
const strings = A.unique('abba');

type Strings = Expect<Equal<typeof strings, string[]>>;
const mixed: (number | undefined)[] = [1, undefined];
const safeSparse = A.unique(mixed, (a, b) => a === b);

type SafeSparse = Expect<Equal<typeof safeSparse, (number | undefined)[]>>;
const callable = (value: number): string => value.toFixed();
const functions = leaf([callable]);

type Functions = Expect<Equal<typeof functions, ((value: number) => string)[]>>;
const output = functions.map((fn) => {
  // @ts-expect-error literal callable elements retain their signature
  fn('wrong');

  return fn(1);
});

type Output = Expect<Equal<typeof output, string[]>>;

const bound = function (this: { enabled: boolean }, a: number, b: number) {
  return this.enabled && a === b;
}.bind({ enabled: true });

A.unique([1, 2], bound);
A.unique([1], function (this: undefined, a, b) {
  return a === b;
});
A.unique([1], function (this: void, a, b) {
  return a === b;
});
A.unique([1], function (this: unknown, a, b) {
  return a === b;
});
A.unique(data, (a: object, b: object) => a === b); // Broader comparison domain remains valid.
A.unique(data, (a) => a.id === 1); // Comparators may ignore an argument.

// @ts-expect-error unique does not supply an object receiver
A.unique(data, function (this: { enabled: boolean }, a, b) {
  return this.enabled && a.id === b.id;
});
// @ts-expect-error unique does not supply the source array as receiver
A.unique([1], function (this: number[], a, b) {
  return this.length > 0 && a === b;
});
// @ts-expect-error an undefined receiver does not satisfy a null-only receiver
A.unique([1], function (this: null, a, b) {
  return a === b;
});
// @ts-expect-error named exported comparator alias has the same receiver contract
const badReceiver: A.Equality<number> = function (this: { enabled: boolean }, a, b) {
  return this.enabled && a === b;
};

const compare: A.Equality<number> = (a, b) => a === b;

type AliasParity = Expect<Equal<Equality<number>, A.Equality<number>>>;
type ComparatorReceiver = Expect<Equal<ThisParameterType<A.Equality<number>>, undefined>>;
type ComparatorArguments = Expect<Equal<Parameters<A.Equality<number>>, [a: number, b: number]>>;
type ComparatorResult = Expect<Equal<ReturnType<A.Equality<number>>, boolean>>;
compare(1, 2);
// @ts-expect-error comparator results are boolean, not numeric orderings
A.unique([1, 2], (a, b) => a - b);
// @ts-expect-error async comparators are not awaited
A.unique([1, 2], async (a, b) => a === b);
// @ts-expect-error incompatible value parameter
A.unique([1], (a: string, b: string) => a === b);
// @ts-expect-error null is not array-like
A.unique(null);
// @ts-expect-error sets are iterable but not array-like
A.unique(new Set([1]));
// @ts-expect-error a required input is missing
A.unique();
function makeDeduplicator<T>(equals?: A.Equality<T>) {
  return (source: ArrayLike<T>) => unique<T>(source, equals);
}

const writer = makeDeduplicator<number>((a, b) => a === b);

type Factory = Expect<Equal<typeof writer, (source: ArrayLike<number>) => number[]>>;
function generic<T>(source: ArrayLike<T>, compare: A.Equality<T>): T[] {
  return A.unique(source, compare);
}

const genericResult = generic(data, (a, b) => a.id === b.id);

type Generic = Expect<Equal<typeof genericResult, { id: number }[]>>;
