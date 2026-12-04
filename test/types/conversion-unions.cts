import A = require('go-arrays');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

declare const unionValue: number[] | null;
const unionResult = A.asArray(unionValue);

type UnionResult = Expect<Equal<typeof unionResult, number[] | null[]>>;
// @ts-expect-error runtime may return a flat number array
const unsafeUnion: (number[] | null)[] = unionResult;

declare const variadic: number[][];
const spreadResult = A.asArray(...variadic);

type SpreadResult = Expect<Equal<typeof spreadResult, number[][] | number[]>>;
// @ts-expect-error a single array argument is returned directly, not nested
const unsafeSpread: number[][] = spreadResult;

declare const optional: [number[]?];
const optionalResult = A.asArray(...optional);
// @ts-expect-error optional spread may contain exactly one array
const unsafeOptional: [number[]?] = optionalResult;

declare const bool: boolean;
const boolResult = A.asArray(bool);

type Bool = Expect<Equal<typeof boolResult, boolean[]>>;
const scalar = A.asArray(1);

type Scalar = Expect<Equal<typeof scalar, number[]>>;
const absent = A.asArray();

type Empty = Expect<Equal<typeof absent, never[]>>;
const tuple = A.asArray(1, 'x');

type Tuple = Expect<Equal<typeof tuple, [number, string]>>;
const readonlyInput = [1, 2] as const;
const readonlyResult = A.asArray(readonlyInput);

type Readonly = Expect<Equal<typeof readonlyResult, readonly [1, 2]>>;
declare const scalarList: number[];
const scalarSpread = A.asArray(...scalarList);

type ScalarSpread = Expect<Equal<typeof scalarSpread, number[]>>;
declare const atLeastTwo: [number[], number[], ...number[][]];
const notUnwrapped = A.asArray(...atLeastTwo);

type NotUnwrapped = Expect<Equal<typeof notUnwrapped, [number[], number[], ...number[][]]>>;
declare const choice: [number[]] | [string, boolean];
const choiceResult = A.asArray(...choice);

type Choice = Expect<Equal<typeof choiceResult, number[] | [string, boolean]>>;
