/**
 * Creates an array by copying the first input and concatenating the remaining values.
 *
 * The first input is copied positionally, regardless of its spreadability flag. Later inputs follow
 * native `Symbol.isConcatSpreadable` rules; arrays normally spread and scalars remain single values.
 * Holes and item references are preserved.
 *
 * @param arrays The first input must be array-like; later arguments use native concatenation
 * spreadability.
 * @returns A new array containing the copied first input and the concatenated values, or `[]` with no
 * arguments.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {RangeError} if the resulting array would exceed the maximum array length.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.concat([1], [2], 3);         // => [1, 2, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#concatarrays
 */
import { concat } from '../index.js';
export = concat;
