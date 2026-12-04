/** Literal depths through 20 are inferred; other/dynamic depths stay conservative.
 * A structural array-like payload can be a retained record or an expanded array.
 */
type Depth = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20;
type Previous = [never, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
export type FlatValue<T, D extends number> = D extends Depth
  ? D extends 0
    ? T
    : T extends readonly (infer Value)[]
      ? FlatValue<Value, Previous[D]>
      : T extends object
        ? T extends ArrayLike<infer Value>
          ? T | FlatValue<Value, Previous[D]>
          : readonly unknown[] extends T
            ? unknown
            : T
        : T
  : unknown;
