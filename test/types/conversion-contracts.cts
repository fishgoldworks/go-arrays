import A = require('go-arrays');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

const optional: number[] & { [Symbol.isConcatSpreadable]?: boolean } = [2];

optional[Symbol.isConcatSpreadable] = false;
const maybeNested = A.concat([1], optional);

type Optional = Expect<Equal<typeof maybeNested, (number | typeof optional)[]>>;
// @ts-expect-error false flags contribute an array object, not its element
const unsafeNumbers: number[] = maybeNested;

maybeNested.forEach((value) => {
  // @ts-expect-error callback inference must account for an unspread array
  value.toFixed();
  if (typeof value === 'number') value.toFixed();
});

const truthy = { 0: 'value', length: 1, label: 'record', [Symbol.isConcatSpreadable]: 1 as const };
const maybeValues = A.concat([], truthy);
// @ts-expect-error nonboolean flags can spread objects; not always an array of records
const unsafeRecords: (typeof truthy)[] = maybeValues;

maybeValues.forEach((value) => {
  // @ts-expect-error a spread item has no record label
  value.label.toUpperCase();
});
const optionalRecord: { 0: number; length: number; [Symbol.isConcatSpreadable]?: true } = { 0: 1, length: 1 };
const optionalRecordResult = A.concat([], optionalRecord);

type OptionalRecord = Expect<Equal<typeof optionalRecordResult, (number | typeof optionalRecord)[]>>;
const trueFlag = { 0: 'value', length: 1, [Symbol.isConcatSpreadable]: true as const };
const trueResult = A.concat([], trueFlag);

type TrueResult = Expect<Equal<typeof trueResult, string[]>>;
const falseFlag = Object.assign([1], { [Symbol.isConcatSpreadable]: false as const });
const falseResult = A.concat([], falseFlag);

type FalseResult = Expect<Equal<typeof falseResult, (typeof falseFlag)[]>>;
const undefinedFlag = Object.assign([1], { [Symbol.isConcatSpreadable]: undefined });
const defaultResult = A.concat([], undefinedFlag);

type DefaultResult = Expect<Equal<typeof defaultResult, number[]>>;
const nullFlag = Object.assign([1], { [Symbol.isConcatSpreadable]: null });
const nullResult = A.concat([], nullFlag);

type NullResult = Expect<Equal<typeof nullResult, (typeof nullFlag)[]>>;
const firstInputResult = A.concat(falseFlag);

type FirstInput = Expect<Equal<typeof firstInputResult, number[]>>;
const ordinary = A.concat([1], ['two'], true);

type Ordinary = Expect<Equal<typeof ordinary, (number | 'two' | true)[]>>;

declare const erased: ArrayLike<number>;
const maybeUnwrapped = A.asArray(erased);
// @ts-expect-error an ArrayLike can be an actual array returned without wrapping
const unsafeWrapped: ArrayLike<number>[] = maybeUnwrapped;

maybeUnwrapped.forEach((value) => {
  // @ts-expect-error callback elements may be numbers rather than array-like values
  const mustBeArrayLike: ArrayLike<number> = value;

  if (typeof value === 'number') value.toFixed();
  else value.length.toFixed();
});
declare const broad: object;
const broadResult = A.asArray(broad);
// @ts-expect-error broad objects can describe arrays containing primitive values
const unsafeObjects: object[] = broadResult;

declare const broadArguments: ArrayLike<number>[];
const broadSpread = A.asArray(...broadArguments);
// @ts-expect-error exactly one actual array is returned directly even through an array-like type
const unsafeSpread: ArrayLike<number>[] = broadSpread;
const ordinaryRecord = A.asArray({ id: 1 });

type RecordControl = Expect<Equal<typeof ordinaryRecord, { id: number }[]>>;
const readonlyArray = [1, 2] as const;
const unchanged = A.asArray(readonlyArray);

type IdentityControl = Expect<Equal<typeof unchanged, typeof readonlyArray>>;
const booleans = A.asArray(true as boolean);

type BooleanControl = Expect<Equal<typeof booleans, boolean[]>>;
const twoArguments = A.asArray(erased, erased);

type TwoControl = Expect<Equal<typeof twoArguments, [ArrayLike<number>, ArrayLike<number>]>>;

const numericScalar = A.asArray(1);

type NumericScalar = Expect<Equal<typeof numericScalar, number[]>>;
const stringScalar = A.asArray('text');

type StringScalar = Expect<Equal<typeof stringScalar, string[]>>;
declare const unknownValue: unknown;
const unknownArray = A.asArray(unknownValue);

const readableUnknownArray: readonly unknown[] = unknownArray;

// @ts-expect-error an unknown value may be a readonly array returned unchanged
unknownArray.push('new');

declare const unknownArguments: unknown[];
const unknownSpread = A.asArray(...unknownArguments);
const readableUnknownSpread: readonly unknown[] = unknownSpread;

// @ts-expect-error a dynamic spread can contain exactly one readonly array
unknownSpread.push('new');

const mutableCopy: unknown[] = A.copy(unknownArray);

mutableCopy.push('new');

const multipleUnknowns = A.asArray(unknownValue, unknownValue);

type MultipleUnknowns = Expect<Equal<typeof multipleUnknowns, [unknown, unknown]>>;
