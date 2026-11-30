import type { IsArrayIndex } from './array-index-types';

/** Declaration-only helpers. Dynamic or very deep paths deliberately stay unknown. */
type Path = PropertyKey | readonly PropertyKey[];
declare const missingPath: unique symbol;
type MissingPath = typeof missingPath;

// String punctuation is syntax; key tuples are the escape for literal punctuation.
type NormalizeBrackets<S extends string, Depth extends unknown[] = []> = Depth['length'] extends 16
  ? string
  : S extends `${infer Head}[${infer Index}]${infer Tail}`
    ? NormalizeBrackets<`${Head}${Head extends '' ? '' : '.'}${Index}${Tail}`, [...Depth, unknown]>
    : S;
type SplitDots<S extends string, Depth extends unknown[] = []> = string extends S
  ? readonly PropertyKey[]
  : Depth['length'] extends 16
    ? readonly PropertyKey[]
    : S extends `${infer Head}.${infer Tail}`
      ? readonly [Head, ...SplitDots<Tail, [...Depth, unknown]>]
      : readonly [S];
type Parts<P extends Path> = P extends readonly PropertyKey[]
  ? P
  : P extends string
    ? SplitDots<NormalizeBrackets<P>>
    : P extends PropertyKey
      ? readonly [P]
      : never;

type At<T, K extends PropertyKey> = K extends keyof T
  ? T[K]
  : K extends `${infer N extends number}`
    ? N extends keyof T
      ? T[N]
      : MissingPath
    : K extends number
      ? `${K}` extends keyof T
        ? T[`${K}`]
        : MissingPath
      : MissingPath;

type Read<T, Keys extends readonly PropertyKey[]> = number extends Keys['length']
  ? unknown
  : Keys extends readonly []
    ? T extends MissingPath
      ? unknown
      : T
    : T extends null | undefined
      ? undefined
      : T extends MissingPath
        ? unknown
        : Keys extends readonly [infer K extends PropertyKey, ...infer Rest extends PropertyKey[]]
          ? Read<At<T, K>, Rest>
          : unknown;

// Identify a canonical property key, accounting for numeric path strings.
type ResolvedKey<T, K extends PropertyKey> = K extends keyof T
  ? K
  : K extends `${infer N extends number}`
    ? N extends keyof T
      ? N
      : never
    : K extends number
      ? `${K}` extends keyof T
        ? `${K}`
        : never
      : never;
type IsNumeric<K> = K extends number | `${number}` ? true : false;

// Mirror the runtime choice of [] versus {}. Array builtins and required
// augmentation fields are part of the shape, even when optional in the target.
// K is distributed below: a union path writes one property, not all properties.
type CreatedShape<T, K extends PropertyKey> =
  IsArrayIndex<K> extends true ? WriteAt<T, K>[] & { [P in K]: WriteAt<T, K> } : { [P in K]: WriteAt<T, K> };
type CanCreate<T, Keys extends readonly PropertyKey[]> = unknown extends T
  ? true
  : T extends MissingPath
    ? true
    : Keys extends readonly []
      ? true
      : Keys extends readonly [infer K extends PropertyKey, ...infer Rest extends PropertyKey[]]
        ? K extends PropertyKey
          ? T extends readonly unknown[]
            ? number extends T['length']
              ? IsArrayIndex<K> extends true
                ? CreatedShape<T, K> extends T
                  ? CanCreate<NonNullable<T[number]>, Rest>
                  : false
                : false
              : false
            : T extends object
              ? CreatedShape<T, K> extends T
                ? CanCreate<NonNullable<At<T, K>>, Rest>
                : false
              : false
          : false
        : false;
type CompleteCreation<T, Keys extends readonly PropertyKey[]> = [NonNullable<T>] extends [never]
  ? false
  : false extends CanCreate<NonNullable<T>, Keys>
    ? false
    : true;
type CreationSafe<T, Keys extends readonly PropertyKey[], CanBeAbsent extends boolean> = CanBeAbsent extends true
  ? CompleteCreation<T, Keys>
  : [Extract<T, null | undefined>] extends [never]
    ? true
    : CompleteCreation<T, Keys>;

// Indexed access includes implicit undefined even with exact optional properties.
// Required<Pick<...>> recovers the write type under that compiler mode.
type ExactOptional = { value: undefined } extends { value?: never } ? false : true;
type WriteAt<T, K extends PropertyKey> = [ResolvedKey<T, K>] extends [never]
  ? unknown
  : ExactOptional extends true
    ? Required<Pick<T, ResolvedKey<T, K>>>[ResolvedKey<T, K>]
    : At<T, K>;

// Array and dictionary lookups can be absent even when T[K] is nonnullable.
type MayBeAbsent<T, K extends PropertyKey> = T extends readonly unknown[]
  ? number extends T['length']
    ? IsNumeric<K>
    : false
  : string extends keyof T
    ? true
    : number extends keyof T
      ? IsNumeric<K>
      : false;

// A union of function parameters is intersected, rather than unioning writable
// values. One assignment must be valid for every possible path/record variant.
type ValueCase<T> = (value: T) => void;
type WriteCases<
  T,
  Keys extends readonly PropertyKey[],
  CanBeAbsent extends boolean = false
> = number extends Keys['length']
  ? ValueCase<unknown>
  : Keys extends readonly []
    ? ValueCase<T extends MissingPath ? unknown : T>
    : CreationSafe<T, Keys, CanBeAbsent> extends false
      ? ValueCase<never>
      : T extends null | undefined | MissingPath
        ? ValueCase<unknown>
        : // Classification only: include callable, construct-only and broadly typed functions.
          // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
          T extends string | number | boolean | bigint | symbol | Function
          ? ValueCase<never>
          : Keys extends readonly [infer K extends PropertyKey, ...infer Rest extends PropertyKey[]]
            ? K extends PropertyKey
              ? Rest extends []
                ? ValueCase<WriteAt<T, K>>
                : WriteCases<At<T, K>, Rest, MayBeAbsent<T, K>>
              : never
            : ValueCase<unknown>;
type Cases<T, P extends Path> = P extends unknown ? WriteCases<T, Parts<P>> : never;

export type GetPathValue<T, P extends Path> = Read<T, Parts<P>>;
export type SetPathValue<T, P extends Path> = Cases<T, P> extends ValueCase<infer Value> ? Value : never;
