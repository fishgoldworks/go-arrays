/**
 * Checks whether an array-like value contains a strictly equal value.
 *
 * Functions and arrays are always literal values. `NaN` does not match itself; signed zeros match. Absent
 * positions are skipped.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param value The literal value to match with `===`.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns `true` if a present value matches with `===`; otherwise `false`.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.contains([1, 2], 2);         // => true
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#containsarray-value-fromindex
 */
import { contains } from '../index.js';
export = contains;
