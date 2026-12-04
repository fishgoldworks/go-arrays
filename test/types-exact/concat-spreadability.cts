import A = require('go-arrays');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Assert<T extends true> = T;

const nonSpread = Object.assign([2], { [Symbol.isConcatSpreadable]: false as const });
const nested = A.concat([1], nonSpread);

type _Nested = Assert<Equal<typeof nested, (number | typeof nonSpread)[]>>;

const spreadable = { 0: 'x', length: 1, [Symbol.isConcatSpreadable]: true as const };
const mixed = A.concat([1], spreadable);

type _Mixed = Assert<Equal<typeof mixed, (number | string)[]>>;

const ordinary = A.concat([1], [2, 3]);

type _Ordinary = Assert<Equal<typeof ordinary, number[]>>;

function checkStructuralConcatInputs() {
  type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
  type Expect<T extends true> = T;
  const hidden: ArrayLike<number> = [42];
  const possibleArray = A.concat([], hidden);

  type PossibleArray = Expect<Equal<typeof possibleArray, (number | ArrayLike<number>)[]>>;
  // @ts-expect-error an array-like object can be an actual array that contributes numbers
  const onlyRecords: ArrayLike<number>[] = possibleArray;
  const broad: object = [42];
  const uncertain = A.concat([], broad);

  type Broad = Expect<Equal<typeof uncertain, unknown[]>>;
  // @ts-expect-error broad object inputs can expand to primitive items
  const onlyObjects: object[] = uncertain;
  const upper: object = [42];
  const uncertainUpper = A.concat([], upper);

  type Upper = Expect<Equal<typeof uncertainUpper, unknown[]>>;
  const typed = new Uint8Array([1]);
  const typedResult = A.concat([], typed);

  type Typed = Expect<Equal<typeof typedResult, (number | typeof typed)[]>>;
  const fn = Object.assign(function () {}, { 0: 1 });
  const callable = A.concat([], fn);

  type Callable = Expect<Equal<typeof callable, (typeof fn)[]>>;
  const record = { value: 1 };
  const ordinary = A.concat([], record);

  type Ordinary = Expect<Equal<typeof ordinary, (typeof record)[]>>;
  const text = A.concat([], 'text');

  type Text = Expect<Equal<typeof text, 'text'[]>>;
  const optionalFlag: ArrayLike<number> & { [Symbol.isConcatSpreadable]?: false } = [42];
  const optional = A.concat([], optionalFlag);

  type Optional = Expect<Equal<typeof optional, (number | typeof optionalFlag)[]>>;
}
