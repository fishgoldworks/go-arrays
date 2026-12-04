/**
 * Returns the index of the first strictly equal value.
 *
 * Functions and arrays are literal values. Matching uses `===`, skips absent positions and never matches
 * `NaN`.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param value The literal value to match with `===`.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns The matching source index, or `-1` when no present value matches.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.indexOf([1, 2, 1], 1);       // => 0
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#indexofarray-value-fromindex
 */
import { indexOf } from '../index.js';
export = indexOf;
