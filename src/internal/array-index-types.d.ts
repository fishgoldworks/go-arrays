/** Match path.js arrayIndex: canonical decimal integers in [0, 2^32 - 2]. */
type Digit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';
type Smaller = {
  '0': never;
  '1': '0';
  '2': '0' | '1';
  '3': '0' | '1' | '2';
  '4': '0' | '1' | '2' | '3';
  '5': '0' | '1' | '2' | '3' | '4';
  '6': '0' | '1' | '2' | '3' | '4' | '5';
  '7': '0' | '1' | '2' | '3' | '4' | '5' | '6';
  '8': '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7';
  '9': '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8';
};
type LessThan<S extends string, Limit extends string> = S extends `${infer Head extends Digit}${infer Tail}`
  ? Limit extends `${infer Bound extends Digit}${infer Rest}`
    ? Head extends Bound
      ? LessThan<Tail, Rest>
      : Head extends Smaller[Bound]
        ? true
        : false
    : false
  : false;
type DigitCount<S extends string, Count extends unknown[] = []> = S extends ''
  ? Count['length']
  : Count['length'] extends 10
    ? 11
    : S extends `${Digit}${infer Rest}`
      ? DigitCount<Rest, [...Count, unknown]>
      : never;
type IndexString<S extends string> = string extends S
  ? false
  : S extends '' | `0${string}`
    ? S extends '0'
      ? true
      : false
    : [DigitCount<S>] extends [never]
      ? false
      : DigitCount<S> extends 10
        ? LessThan<S, '4294967295'>
        : DigitCount<S> extends 0 | 11
          ? false
          : true;
export type IsArrayIndex<K extends PropertyKey> = K extends string | number ? IndexString<`${K}`> : false;
