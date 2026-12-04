import A = require('go-arrays');
import find = require('go-arrays/find');
import search = require('go-arrays/src/search.js');
import findAll = require('go-arrays/findAll.js');
import searchAll = require('go-arrays/src/searchAll');

type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

const source: readonly (number | string | undefined)[] = [1, 'two', undefined];
const first = find(source, function (value, index, array): value is number {
  const typedValue: number | string | undefined = value;
  const typedIndex: number = index;
  const typedThis: ArrayLike<number | string | undefined> = this;
  const typedArray: typeof typedThis = array;
  // @ts-expect-error a source element is not known to be a number before narrowing
  const unsafelyNarrowed: number = value;

  return typeof typedValue === 'number' && typedIndex < typedArray.length;
});

type First = Expect<Equal<typeof first, number | undefined>>;
const last = A.findLast(source, (value): value is string => typeof value === 'string');

type Last = Expect<Equal<typeof last, string | undefined>>;
const values = findAll(source, (value): value is number => typeof value === 'number');

type Values = Expect<Equal<typeof values, number[]>>;
const record = search(source, (value): value is string => typeof value === 'string');

type RecordResult = Expect<Equal<typeof record, A.Match<string> | undefined>>;
const reverseRecord = A.searchLast(source, (value): value is undefined => value === undefined);

type ReverseRecord = Expect<Equal<typeof reverseRecord, A.Match<undefined> | undefined>>;
const records = searchAll(source, (value): value is number => typeof value === 'number');

type Records = Expect<Equal<typeof records, A.Match<number>[]>>;
records.forEach((item) => {
  const value: number = item.value;
  const index: number = item.index;

  value.toFixed(index);
  // @ts-expect-error presence is private replacement metadata, not a public record field
  void item.present;
});
const holes = A.findAll(source, (value): boolean => value === undefined);

type Holes = Expect<Equal<typeof holes, (number | string | undefined)[]>>;
// @ts-expect-error explicitly optional source data cannot become a number-only result
const missingValuesIgnored: number[] = holes;
const predicate: A.Predicate<number | string | undefined> = function (value, index, array) {
  const typed: number | string | undefined = value;
  const context: typeof array = this;

  return typed !== undefined && index < context.length;
};

const allIndexes = A.findAllIndexes(source, [predicate, A.literal(undefined)]);
const firstIndex = A.findIndex(source, predicate);
const lastIndex = A.findLastIndex(source, predicate);
const count = A.count(source, predicate);

type AllIndexes = Expect<Equal<typeof allIndexes, number[]>>;
type FirstIndex = Expect<Equal<typeof firstIndex, number>>;
type LastIndex = Expect<Equal<typeof lastIndex, number>>;
type Count = Expect<Equal<typeof count, number>>;

const item = [1];
const rows: number[][] = [item];
const byIdentity = A.find(rows, item);

type LiteralArray = Expect<Equal<typeof byIdentity, number[] | undefined>>;
A.findAll(rows, [item]);
A.findAll(rows, A.literal(item));
// @ts-expect-error a bare array is an alternatives list, not one array-valued target
A.findAll(rows, item);
// @ts-expect-error match type guard must narrow, not invent values outside the source type
A.search([1, 2], (value): value is string => typeof value === 'string');
// @ts-expect-error start positions must be numeric
A.count(source, predicate, '0');

function firstNumber(values: readonly (string | number)[]) {
  return A.search(values, (value): value is number => typeof value === 'number');
}

type FactorySignature = Expect<
  Equal<typeof firstNumber, (values: readonly (string | number)[]) => A.Match<number> | undefined>
>;
const callbacks = [(value: number) => value.toFixed()];
const callback = A.find(callbacks, A.literal(callbacks[0]!));

if (callback) {
  const text: string = callback(1);

  // @ts-expect-error function payload parameter type is retained
  callback('bad');
}

function checkConcreteCollectionCallbacks() {
  type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
  type Expect<T extends true> = T;
  const source: (number | string)[] = [1, 'two'];
  const guard = function (
    this: typeof source,
    value: number | string,
    index: number,
    original: typeof source
  ): value is number {
    const receiver: typeof source = this;
    const same: typeof source = original;

    return typeof value === 'number' && index < receiver.length && same === receiver;
  };

  const first = A.find(source, guard);
  const last = A.findLast(source, guard);
  const all = A.findAll(source, guard);
  const match = A.search(source, guard);
  const lastMatch = A.searchLast(source, guard);
  const matches = A.searchAll(source, guard);
  const filtered = A.filter(source, guard);
  const divided = A.partition(source, guard);

  type First = Expect<Equal<typeof first, number | undefined>>;
  type Last = Expect<Equal<typeof last, number | undefined>>;
  type All = Expect<Equal<typeof all, number[]>>;
  type Match = Expect<Equal<typeof match, A.Match<number> | undefined>>;
  type LastMatch = Expect<Equal<typeof lastMatch, A.Match<number> | undefined>>;
  type Matches = Expect<Equal<typeof matches, A.Match<number>[]>>;
  type Filtered = Expect<Equal<typeof filtered, number[]>>;
  type Divided = Expect<Equal<typeof divided, [number[], string[]]>>;
  const predicate: A.Predicate<number | string, typeof source> = function (value) {
    return typeof value === 'number';
  };

  A.find(source, predicate);
  A.findLast(source, predicate);
  A.findAll(source, predicate);
  A.findIndex(source, predicate);
  A.findLastIndex(source, predicate);
  A.findAllIndexes(source, predicate);
  A.count(source, predicate);
  A.search(source, predicate);
  A.searchLast(source, predicate);
  A.searchAll(source, predicate);
  A.filter(source, predicate);
  const truthy = A.partition(source, predicate);

  type Truthy = Expect<Equal<typeof truthy, [(number | string)[], (number | string)[]]>>;
  const readonly: readonly (number | string)[] = source;

  // @ts-expect-error a callback requiring a mutable array cannot assume a readonly source is writable
  A.filter(readonly, guard);
  // @ts-expect-error an incompatible callback receiver cannot be bound to this collection
  A.find(source, function (this: Date, value) {
    return this.getTime() === value;
  });
  const record = { 0: 1, 1: 'two', length: 2, label: 'values' };
  const recordParts = A.partition(record, function (value, index, original): value is number {
    const receiver: typeof record = this;
    const same: typeof record = original;
    const item: number | string = value;

    // @ts-expect-error source element inference must not become any
    value.toFixed();

    return typeof item === 'number' && index < receiver.length && same.label === 'values';
  });

  type RecordParts = Expect<Equal<typeof recordParts, [number[], string[]]>>;

  const mixedTargets = A.findAll(source, [predicate, A.literal('two')]);
  const mixedIndexes = A.findAllIndexes(source, [predicate, A.literal('two')]);
  const mixedMatches = A.searchAll(source, [predicate, A.literal('two')]);

  type MixedTargets = Expect<Equal<typeof mixedTargets, (number | string)[]>>;
  type MixedIndexes = Expect<Equal<typeof mixedIndexes, number[]>>;
  type MixedMatches = Expect<Equal<typeof mixedMatches, A.Match<number | string>[]>>;
  const ordinaryRecord = A.find(record, function (value, index, original) {
    const receiver: typeof record = this;
    const originalRecord: typeof record = original;
    const typed: number | string = value;

    // @ts-expect-error numeric-record values must not degrade to any
    value.toFixed();

    return typeof typed === 'number' && index < receiver.length && originalRecord.label === 'values';
  });

  type OrdinaryRecord = Expect<Equal<typeof ordinaryRecord, number | string | undefined>>;
  const disjoint: number[] | string[] = Math.random() > 0.5 ? [1] : ['two'];
  const unionParts = A.partition(disjoint, function (value, index, original): value is number {
    const receiver: typeof disjoint = this;
    const originalUnion: typeof disjoint = original;

    return typeof value === 'number' && index < receiver.length && originalUnion === receiver;
  });
  const unionMatches = A.findAll(disjoint, (value): boolean => typeof value === 'number');

  type UnionParts = Expect<Equal<typeof unionParts, [number[], string[]]>>;
  type UnionMatches = Expect<Equal<typeof unionMatches, (number | string)[]>>;
}
