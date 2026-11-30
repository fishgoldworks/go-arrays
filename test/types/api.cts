import A = require('go-arrays');
import chunk = require('go-arrays/chunk');
import uniqueBy = require('go-arrays/src/uniqueBy.js');
import literal = require('go-arrays/literal.js');
import countBy = require('go-arrays/src/countBy');
import keyBy = require('go-arrays/keyBy');
import partition = require('go-arrays/partition');
import move = require('go-arrays/move');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
const records = [{ id: 1, name: 'Mina', profile: { age: 42 }, rows: [{ enabled: true }] }];
const rows = uniqueBy(records, (value, index, original) => {
  const same: typeof records = original;

  return value.id + index;
});

type UniqueRecords = Expect<Equal<typeof rows, typeof records>>;
const chunks = chunk([1, 2, 3], 2);

type Chunks = Expect<Equal<typeof chunks, number[][]>>;
const counts = countBy(records, function (value) {
  const same: typeof records = this;

  return value.id;
});

type Counts = Expect<Equal<typeof counts, Map<number, number>>>;
const keyed = keyBy(records, (row) => row.id, { duplicates: 'last' });

type Keyed = Expect<Equal<typeof keyed, Map<number, (typeof records)[number]>>>;
const source: (number | string)[] = [1, 'x'];
const parts = partition(source, (value): value is number => typeof value === 'number');

type Partition = Expect<Equal<typeof parts, [number[], string[]]>>;
const allParts = A.partition(source, (value) => Boolean(value));

type PartitionPlain = Expect<Equal<typeof allParts, [(string | number)[], (string | number)[]]>>;
const moved: number[] = move([1, 2], 0, -1);
const wrapped: A.Literal<number> = literal(1);
const handler = () => 1;

A.find([handler], A.literal(handler));
A.findAll([handler], [A.literal(handler)]);
A.replaceAll([handler], A.literal(handler), A.literal(handler));
const immutableLiteral: number = wrapped.value;

// @ts-expect-error wrappers cannot be mutated
wrapped.value = 2;
// @ts-expect-error ordinary objects cannot forge Literal
const forged: A.Literal<number> = { value: 1 };

// @ts-expect-error selectors must be callable
A.uniqueBy([], 'id');
// @ts-expect-error keyBy rejects misspelled policies
A.keyBy(records, (row) => row.id, { duplicates: 'overwrite' });
const readonlyInput = [1, 2] as const;

// @ts-expect-error move requires a mutable array
A.move(readonlyInput, 0, 1);
// @ts-expect-error chunk size is numeric
A.chunk([1], '1');

A.setEach(records, 'id', 2);
A.setEach(records, ['id'], 2);
A.setEach(records, 'profile.age', 43);
A.setEach(records, ['profile', 'age'], 43);
A.setEach(records, 'rows[0].enabled', false);
// @ts-expect-error known property must not accept another type or widen T
A.setEach(records, 'id', 'invalid');
// @ts-expect-error inline source must not be widened from replacement value
A.setEach([{ id: 1 }], 'id', 'invalid');
// @ts-expect-error explicit key tuples retain static type checking
A.setEach(records, ['id'], 'invalid');
// @ts-expect-error known nested dot path type
A.setEach(records, 'profile.age', 'invalid');
// @ts-expect-error known nested tuple path type
A.setEach(records, ['profile', 'age'], 'invalid');
// @ts-expect-error known numeric bracket path type
A.setEach(records, 'rows[0].enabled', 'invalid');
// @ts-expect-error array index tuples preserve known path type
A.setEach(records, ['rows', 0, 'enabled'], 1);
const dotted = [{ 'a.b': 1, a: { b: true }, 'x[0]': 'value' }];

A.setEach(dotted, ['a.b'], 2);
A.setEach(dotted, 'a.b', false);
A.setEach(dotted, ['x[0]'], 'new');
// @ts-expect-error a.b is parsed, not treated as literal punctuation
A.setEach(dotted, 'a.b', 2);
// @ts-expect-error tuple escapes punctuation
A.setEach(dotted, ['a.b'], false);
const symbol = Symbol('key');
const oddKeys = [{ [symbol]: 2, 0: true, '': 'empty' }];

A.setEach(oddKeys, symbol, 3);
A.setEach(oddKeys, 0, false);
A.setEach(oddKeys, '', 'new');
// @ts-expect-error symbol key values are checked
A.setEach(oddKeys, symbol, 'wrong');
// @ts-expect-error numeric key values are checked
A.setEach(oddKeys, 0, 'wrong');
const optional: { profile?: { age: number } | null; value?: number }[] = [];

A.setEach(optional, 'profile.age', 3);
A.setEach(optional, 'value', undefined);
// @ts-expect-error nullable parents do not hide known property types
A.setEach(optional, 'profile.age', 'wrong');
const values: { value: number | string }[] = [];

A.setEach(values, 'value', 'allowed');
A.setEach(values, 'value', 1);
// @ts-expect-error a value union does not allow arbitrary values
A.setEach(values, 'value', true);
declare const unionKey: 'id' | 'name';
// @ts-expect-error a union path must safely support every possible path
A.setEach(records, unionKey, 3);
declare const knownOrNew: 'id' | 'newField';
A.setEach(records, knownOrNew, 3);
// @ts-expect-error unknown extension path must not hide known union branch
A.setEach(records, knownOrNew, 'wrong');
declare const variants: ({ kind: 'numeric'; value: number } | { kind: 'text'; value: string })[];
// @ts-expect-error one write must be compatible with every record variant
A.setEach(variants, 'value', 1);
declare const dynamic: string;
declare const dynamicTuple: readonly PropertyKey[];
A.setEach(records, dynamic, 'intentionally dynamic');
A.setEach(records, dynamicTuple, 'intentionally dynamic');
A.setEach(records, ['new', 0, 'field'], true);
A.setEach(records, 'new.field', true);

const ids = A.getEach(records, 'id');

type Ids = Expect<Equal<typeof ids, (number | undefined)[]>>;
const defaultIds = A.getEach(records, 'id', 0);

type DefaultIds = Expect<Equal<typeof defaultIds, number[]>>;
const fallbackIds = A.getEach(records, 'id', 'missing' as const);

type FallbackIds = Expect<Equal<typeof fallbackIds, (number | 'missing')[]>>;
const nested = A.getEach(optional, 'profile.age');

type Nested = Expect<Equal<typeof nested, (number | undefined)[]>>;
const nullDefault = A.getEach(optional, 'profile.age', null);

type NullDefault = Expect<Equal<typeof nullDefault, (number | null)[]>>;
const flags = A.getEach(records, 'rows[0].enabled', false);

type Flags = Expect<Equal<typeof flags, boolean[]>>;
const escaped = A.getEach(dotted, ['a.b']);

type Escaped = Expect<Equal<typeof escaped, (number | undefined)[]>>;
const dynamicValues = A.getEach(records, dynamic);

type Dynamic = Expect<Equal<typeof dynamicValues, unknown[]>>;
const unknownKey = A.getEach(records, 'notDeclared');

type UnknownKey = Expect<Equal<typeof unknownKey, unknown[]>>;
const symbolValues = A.getEach(oddKeys, symbol, 0);

type SymbolValues = Expect<Equal<typeof symbolValues, number[]>>;
// @ts-expect-error missing own properties or rows can still yield undefined
const unsafelyCertain: number[] = A.getEach(records, 'id');

const first = A.search(source, (value): value is number => typeof value === 'number');

type First = Expect<Equal<typeof first, A.Match<number> | undefined>>;
const last = A.searchLast(source, (value): value is number => typeof value === 'number');

type Last = Expect<Equal<typeof last, A.Match<number> | undefined>>;
const all = A.searchAll(source, (value): value is number => typeof value === 'number');

type All = Expect<Equal<typeof all, A.Match<number>[]>>;
const flat = A.flat([[1, 2], [3]]);

type Flat = Expect<Equal<typeof flat, number[]>>;
const flat0 = A.flat([[[1]]], 0);

type Flat0 = Expect<Equal<typeof flat0, number[][][]>>;
const flat1 = A.flat([[[1]]], 1);

type Flat1 = Expect<Equal<typeof flat1, number[][]>>;
const flat2 = A.flat([[[1]]], 2);

type Flat2 = Expect<Equal<typeof flat2, number[]>>;
const flatReadonly = A.flat([[1, 2] as const, [3] as const]);

type FlatReadonly = Expect<Equal<typeof flatReadonly, (1 | 2 | 3)[]>>;
declare const depth: number;
const flatDynamic = A.flat([[[1]]], depth);

type FlatDynamic = Expect<Equal<typeof flatDynamic, unknown[]>>;
const flatInfinity = A.flat([[[1]]], Infinity);

type FlatInfinity = Expect<Equal<typeof flatInfinity, unknown[]>>;
const flatUnsupported = A.flat([[[1]]], 999);

type FlatUnsupported = Expect<Equal<typeof flatUnsupported, unknown[]>>;
const flatDefault = A.flat([[1]], undefined);

type FlatDefault = Expect<Equal<typeof flatDefault, number[]>>;
// @ts-expect-error promises are not valid synchronous equality results
A.unique([1, 2], async () => false);
// @ts-expect-error accidental comparator numbers are not booleans
A.unique([1, 2], (a, b) => a - b);
A.unique([1, 2], (a, b) => a === b);
