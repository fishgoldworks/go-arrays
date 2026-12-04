import A = require('go-arrays');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
const record = { 0: 2, 1: 4, length: 2, label: 'rows' };
const mapped = A.map(record, function (value, index, source) {
  const n: number = value;
  const same: typeof record = source;
  const receiver: typeof record = this;
  const label: string = receiver.label;

  // @ts-expect-error element inference must not degrade to any
  value.toUpperCase();

  return n.toFixed(index) + label + same.label;
});

type Mapped = Expect<Equal<typeof mapped, string[]>>;
const sameRecord = A.forEach(record, function (value, index, source) {
  const n: number = value;
  const receiver: typeof record = this;
  const original: typeof record = source;

  // @ts-expect-error numeric values are not strings
  value.toUpperCase();

  return n.toFixed(index) + receiver.label + original.label;
});

type Original = Expect<Equal<typeof sameRecord, typeof record>>;
const divided = A.partition(record, (value): boolean => value > 2);

type Divided = Expect<Equal<typeof divided, [number[], number[]]>>;
const filtered = A.filter(record, (value): boolean => value > 2);

type Filtered = Expect<Equal<typeof filtered, number[]>>;

const tuple = [1, 'two'] as const;
const tupleMapped = A.map(tuple, (value) => String(value));

type TupleMap = Expect<Equal<typeof tupleMapped, string[]>>;
const tuples = A.partition(tuple, (value): value is 1 => value === 1);

type TupleParts = Expect<Equal<typeof tuples, [1[], 'two'[]]>>;
const explicit = A.partition<number | string, number>(
  [1, 'two'],
  (value): value is number => typeof value === 'number'
);

type Explicit = Expect<Equal<typeof explicit, [number[], string[]]>>;
const empty = A.map([], () => 2);

type Empty = Expect<Equal<typeof empty, number[]>>;
const asyncMapped = A.map(new Uint8Array([1, 2]), async (value) => value.toFixed());

type AsyncMapped = Expect<Equal<typeof asyncMapped, Promise<string>[]>>;
const broad: ArrayLike<unknown> = record;

A.map(broad, (value) => {
  // @ts-expect-error unknown input must stay unknown
  value.toFixed();

  return value;
});
// @ts-expect-error noncallbacks remain invalid
A.map(record, 1);
// @ts-expect-error numeric records cannot use string-only callbacks
A.forEach(record, (value: string) => value);
// @ts-expect-error output groups retain numeric element types
const wrongGroups: [string[], string[]] = divided;

const functions = { 0: (value: number) => value.toFixed(), length: 1 };
const functionsMapped = A.map(functions, (value) => value);

type CallableResult = Expect<Equal<typeof functionsMapped, ((value: number) => string)[]>>;
const invoke = functionsMapped[0]!;
const text: string = invoke(3);

// @ts-expect-error mapped function parameters retain their signature
invoke('bad');

const range = A.iterator([1, 2]);
const self = range[Symbol.iterator]();
const selfAgain = self[Symbol.iterator]();

type Self = Expect<Equal<typeof self, A.RangeIterator<number>>>;
type SelfAgain = Expect<Equal<typeof selfAgain, A.RangeIterator<number>>>;
const hasNext: boolean = self.hasNext();
const next = self.next();

type Next = Expect<Equal<typeof next, IteratorResult<number, undefined>>>;
if (next.done) {
  const absent: undefined = next.value;
} else {
  const number: number = next.value;
}

// @ts-expect-error next may be completed, so unguarded number use is unsafe
self.next().value.toFixed();
const detachedNext: () => IteratorResult<number, undefined> = self.next;

// @ts-expect-error invalid nonnumeric bound
A.iterator([1], '0');
const factory = (input: ArrayLike<number>) => A.iterator(input)[Symbol.iterator]();

type Factory = Expect<Equal<ReturnType<typeof factory>, A.RangeIterator<number>>>;

function transform<T>(input: ArrayLike<T>) {
  return A.map(input, (value) => value);
}

const genericResult = transform({ 0: 2, length: 1 });

type GenericResult = Expect<Equal<typeof genericResult, number[]>>;
const toLabels = (input: ArrayLike<number>) => A.map(input, (value) => value.toFixed());

type FactorySignature = Expect<Equal<typeof toLabels, (input: ArrayLike<number>) => string[]>>;
declare const unionInput: readonly number[] | ArrayLike<string>;
const unionResult = A.map(unionInput, (value) => value);

type UnionResult = Expect<Equal<typeof unionResult, (number | string)[]>>;
