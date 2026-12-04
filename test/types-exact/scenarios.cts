import A = require('go-arrays');
const rows: { top?: number; nested?: { flag?: boolean; explicit?: boolean | undefined }; tuple?: [number, string] }[] =
  [];

A.setEach(rows, 'top', 1);
// @ts-expect-error implicit optional absence is not explicit undefined assignment
A.setEach(rows, 'top', undefined);
A.setEach(rows, 'nested.flag', true);
A.setEach(rows, 'nested.explicit', undefined);
// @ts-expect-error exact optional leaf cannot be set to undefined
A.setEach(rows, ['nested', 'flag'], undefined);
// @ts-expect-error parent tuple creation must provide all required slots
A.setEach(rows, ['tuple', 0], 1);
A.setEach(rows, 'tuple', [1, 'x']);
// @ts-expect-error exact optional parent cannot be explicitly cleared
A.setEach(rows, 'tuple', undefined);
const numeric = [1, 2];

// @ts-expect-error exact options reject an explicitly undefined collision policy
A.keyBy(numeric, (x) => x, { duplicates: undefined });
// @ts-expect-error exact ordering options reject explicit undefined directions
A.orderBy(numeric, [{ select: (x) => x, order: undefined }]);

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
