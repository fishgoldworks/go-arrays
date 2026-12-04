/**
 * Returns the starting index of the first contiguous subarray match.
 *
 * Each indexed pair compares with `===`; holes read as `undefined`. An empty subarray matches a normalised
 * boundary, defaulting to `0`.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param subarray The contiguous sequence to match with `===`; an empty input matches a boundary.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns The matching start index, or `-1` when no subsequence matches.
 * @throws {TypeError} If `array` or `subarray` is not a supported array-like value, or an observed `length`
 * is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.indexOfSub([1, 2, 3, 2], [2, 3]);  // => 1
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#indexofsubarray-subarray-fromindex
 */
import { indexOfSub } from '../index.js';
export = indexOfSub;
