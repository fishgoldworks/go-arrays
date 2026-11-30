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
