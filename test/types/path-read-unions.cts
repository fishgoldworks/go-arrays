import A = require('go-arrays');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
const record = { 0: { id: 1, nested: { name: 'Mina' } }, length: 1 };
const read = A.getEach(record, 'id');
const nested = A.getEach(record, 'nested.name');
const fallback = A.getEach(record, 'id', 'missing' as const);

type Read = Expect<Equal<typeof read, (number | undefined)[]>>;
type Nested = Expect<Equal<typeof nested, (string | undefined)[]>>;
type Fallback = Expect<Equal<typeof fallback, (number | 'missing')[]>>;
declare const union: ({ value: number; shared: number } | { value: string; shared: number })[];
// @ts-expect-error each represented row must accept the write
A.setEach(union, 'value', 1);
A.setEach(union, 'shared', 1);
declare const sourceUnion: { value: number; shared: number }[] | { value: string; shared: number }[];
// @ts-expect-error each represented row must accept the write
A.setEach(sourceUnion, 'value', 1);
const sourceUnionResult = A.setEach(sourceUnion, 'shared', 1);
const sourceUnionRead = A.getEach(sourceUnion, 'value');

type UnionRead = Expect<Equal<typeof sourceUnionRead, (string | number | undefined)[]>>;
const sourceUnionDefault = A.getEach(sourceUnion, 'value', false);

type UnionDefault = Expect<Equal<typeof sourceUnionDefault, (string | number | boolean)[]>>;
declare const path: 'number' | 'string';
const paths = [{ number: 1, string: 'x' }];

// @ts-expect-error each represented path must accept the write
A.setEach(paths, path, 1);
const optional: { parent?: { value: number } }[] = [{}];

A.setEach(optional, 'parent.value', 1);
const optionalSibling: { parent?: { value: number; required: string } }[] = [{}];

// @ts-expect-error newly created parent would miss required
A.setEach(optionalSibling, 'parent.value', 1);
const nullable: { parent: { value: number } | null }[] = [{ parent: null }];

A.setEach(nullable, 'parent.value', 1);
const optionalUnion: { parent?: { value: number } | { value: string } }[] = [{}];

// @ts-expect-error both possible child variants constrain writes
A.setEach(optionalUnion, 'parent.value', 1);
const readonlyMember: { readonly value: number }[] = [{ value: 1 }];

A.setEach(readonlyMember, 'value', 2);
const readonlyChildren: { items: readonly number[] }[] = [{ items: [1] }];

A.setEach(readonlyChildren, ['items', 0], 2);
const readonlyParent: { readonly parent?: { value: number } }[] = [{}];

A.setEach(readonlyParent, 'parent.value', 1);
const escaped = [{ 'a.b': { '[0]': 1 }, items: [[{ id: 2 }]] }];
const escapedRead = A.getEach(escaped, ['a.b', '[0]']);
const indexedRead = A.getEach(escaped, 'items[0][0].id');

type Escaped = Expect<Equal<typeof escapedRead, (number | undefined)[]>>;
type Indexed = Expect<Equal<typeof indexedRead, (number | undefined)[]>>;

const explicitRead = A.getEach<{ id: number }, 'id'>(record, 'id');
const explicitDefault = A.getEach<{ id: number }, 'id', string>(record, 'id', 'missing');

type ExplicitRead = Expect<Equal<typeof explicitRead, (number | undefined)[]>>;
type ExplicitDefault = Expect<Equal<typeof explicitDefault, (number | string)[]>>;

const tagged = Object.assign([1, 2], { '01': 'tag', '1e0': 'alias' });
const erasedRows: number[][] = [tagged];
const paddedKey = A.getEach(erasedRows, ['01'], 0);
const exponentKey = A.getEach(erasedRows, ['1e0'], 0);
const canonicalKey = A.getEach(erasedRows, ['1'], 0);
const numericKey = A.getEach([{ 1: 'numeric' }], ['1'], false);
const declaredKey = A.getEach([tagged], ['01'], false);
const unknownKeyUnion = A.getEach(erasedRows, [(true as boolean) ? '1' : '01'], 0);

type PaddedKey = Expect<Equal<typeof paddedKey, unknown[]>>;
type ExponentKey = Expect<Equal<typeof exponentKey, unknown[]>>;
type CanonicalKey = Expect<Equal<typeof canonicalKey, number[]>>;
type NumericKey = Expect<Equal<typeof numericKey, (string | boolean)[]>>;
type DeclaredKey = Expect<Equal<typeof declaredKey, (string | boolean)[]>>;
type UnknownKeyUnion = Expect<Equal<typeof unknownKeyUnion, unknown[]>>;

A.setEach(erasedRows, ['01'], 'new tag');
A.setEach(erasedRows, ['1e0'], 'new alias');
A.setEach(erasedRows, ['1'], 3);
A.setEach([tagged], ['01'], 'declared tag');
// @ts-expect-error canonical numeric keys still constrain writes
A.setEach(erasedRows, ['1'], 'not a number');
// @ts-expect-error explicitly declared noncanonical keys still constrain writes
A.setEach([tagged], ['01'], 3);
