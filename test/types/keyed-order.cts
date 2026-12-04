import A = require('go-arrays');
import groupBy = require('go-arrays/groupBy');
import orderBy = require('go-arrays/orderBy');
import includeBy = require('go-arrays/includeBy');
import excludeBy = require('go-arrays/excludeBy');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
const rows = [{ id: 1, name: 'Mina', rank: { score: 3 } }];
const groups = groupBy(rows, function (row, index, array) {
  const same: typeof rows = this;
  const original: typeof rows = array;

  return row.id;
});

type Group = Expect<Equal<typeof groups, Map<number, typeof rows>>>;
const selected = includeBy(rows, new Set([1]), (row) => row.id);
const excluded = excludeBy(rows, [1], (row) => row.id);

type Selected = Expect<Equal<typeof selected, typeof rows>>;
type Excluded = Expect<Equal<typeof excluded, typeof rows>>;
function* keys() {
  yield 1;
}

A.includeBy(rows, keys(), (row) => row.id);
A.excludeBy({ 0: rows[0]!, length: 1 }, { 0: 1, length: 1 }, (row) => row.id);
// @ts-expect-error grouping selectors must be callable
A.groupBy(rows, 'id');
// @ts-expect-error keys must be iterable or array-like
A.includeBy(rows, 1, (row) => row.id);

const sorted = orderBy(rows, [
  { select: (row) => row.name, compare: (left, right) => left.localeCompare(right) },
  { select: (row) => row.id, order: 'desc', nulls: 'last', compare: (left, right) => left - right }
]);

type Sorted = Expect<Equal<typeof sorted, typeof rows>>;
const nativeOrder = A.orderBy(rows, [{ select: (row) => row.name }, { select: (row) => row.id, order: 'desc' }]);
const custom = A.orderBy(rows, [{ select: (row) => row.rank, compare: (left, right) => left.score - right.score }]);

A.orderBy(rows, []);
const optionalKeys: { name?: string }[] = [];

A.orderBy(optionalKeys, [{ select: (row) => row.name, compare: (a, b) => a.localeCompare(b) }]);
const callback = function (this: typeof rows, row: (typeof rows)[number], index: number, array: typeof rows) {
  return row.id + index + array.length;
};

A.orderBy(rows, [{ select: callback }]);
const saved: A.OrderRule<(typeof rows)[number], string, typeof rows> = {
  select: (row) => row.name,
  compare: (a, b) => a.localeCompare(b)
};

A.orderBy(rows, [saved]);
// @ts-expect-error directions have a finite vocabulary
A.orderBy(rows, [{ select: (row) => row.id, order: 'up' }]);
// @ts-expect-error null placement has a finite vocabulary
A.orderBy(rows, [{ select: (row) => row.id, nulls: 'top' }]);
// @ts-expect-error compare must return a number
A.orderBy(rows, [{ select: (row) => row.name, compare: (left, right) => left === right }]);
// @ts-expect-error async comparison is not supported
A.orderBy(rows, [{ select: (row) => row.id, compare: async (left, right) => left - right }]);
// @ts-expect-error native ordering of domain objects requires compare
A.orderBy(rows, [{ select: (row) => row.rank }]);
const error: A.DuplicateKeyError<number> = {} as A.DuplicateKeyError<number>;
const code: 'GO_ARRAYS_DUPLICATE_KEY' = error.code;
const key: number = error.key;

// @ts-expect-error error metadata is read-only
error.index = 4;

// Longer heterogeneous lists retain their individual selector/compare types.
const rankRule: A.OrderRule<(typeof rows)[number], { score: number }, typeof rows> = {
  select: (row) => row.rank,
  compare: (left, right) => left.score - right.score
};
const idRule: A.OrderRule<(typeof rows)[number], number, typeof rows> = {
  select: (row) => row.id,
  order: 'asc'
};
const manyRules = [saved, rankRule, idRule, saved, rankRule, idRule, saved] as const;
const longOrdered = A.orderBy(rows, manyRules);

type LongOrdered = Expect<Equal<typeof longOrdered, typeof rows>>;
