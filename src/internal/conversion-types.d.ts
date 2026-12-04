/** An object described structurally may still be an actual array at runtime. */
type StructuralArray<T> =
  T extends ArrayLike<infer E> ? T & readonly E[] : readonly unknown[] extends T ? readonly unknown[] : never;
type PossibleArray<T> =
  | Extract<T, readonly unknown[]>
  // Extract<unknown, object> cannot recover the array case.
  | (unknown extends T ? readonly unknown[] : StructuralArray<Exclude<Extract<T, object>, readonly unknown[]>>);

/** Single-argument arrays are returned unchanged; only nonarrays are wrapped. */
export type AsArrayValue<T> =
  PossibleArray<T> | ([T] extends [readonly unknown[]] ? never : Exclude<T, readonly unknown[]>[]);

/** Dynamic spreads may have exactly one argument and trigger array unwrapping. */
export type AsArrayArguments<T extends unknown[]> = T extends [unknown, unknown, ...unknown[]]
  ? T
  : T extends []
    ? never[]
    : T extends [unknown]
      ? AsArrayValue<T[0]>
      : T | PossibleArray<T[0]>;
