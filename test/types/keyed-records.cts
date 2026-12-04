import A = require('go-arrays');

type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
const record = { 0: { id: 1, name: 'Mina' }, 2: { id: 2, name: 'Tama' }, length: 3, tag: 'source' };

type Row = (typeof record)[0 | 2];
const uniqueRecord = A.uniqueBy(record, (row) => row.id);
const countRecord = A.countBy(record, (row) => row.id);
const keyRecord = A.keyBy(record, (row) => row.id);
const groupRecord = A.groupBy(record, (row) => row.id);
const includeRecord = A.includeBy(record, [1], (row) => row.id);
const excludeRecord = A.excludeBy(record, new Set([1]), (row) => row.id);

type UniqueRecord = Expect<Equal<typeof uniqueRecord, Row[]>>;
type CountRecord = Expect<Equal<typeof countRecord, Map<number, number>>>;
type KeyRecord = Expect<Equal<typeof keyRecord, Map<number, Row>>>;
type GroupRecord = Expect<Equal<typeof groupRecord, Map<number, Row[]>>>;
type IncludeRecord = Expect<Equal<typeof includeRecord, Row[]>>;
type ExcludeRecord = Expect<Equal<typeof excludeRecord, Row[]>>;
const uniqueConstant = A.uniqueBy(record, () => 'key' as const);
const countConstant = A.countBy(record, () => 'key' as const);
const keyConstant = A.keyBy(record, () => 'key' as const);

type UniqueConstant = Expect<Equal<typeof uniqueConstant, Row[]>>;
type CountConstant = Expect<Equal<typeof countConstant, Map<'key', number>>>;
type KeyConstant = Expect<Equal<typeof keyConstant, Map<'key', Row>>>;
A.uniqueBy(record, function (row, index, source) {
  const receiver: typeof record = this;
  const original: typeof record = source;
  const item: Row = row;
  const position: number = index;

  return row.id;
});

// @ts-expect-error a required foreign receiver is invalid
A.countBy(record, function (this: { foreign: true }, row) {
  return row.id;
});
// @ts-expect-error the inferred item has no missing field
A.keyBy(record, (row) => row.missing);
