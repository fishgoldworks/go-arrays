/**
 * Returns the starting index of the last contiguous subarray match.
 *
 * Each indexed pair compares with `===`; holes read as `undefined`. An empty subarray matches a normalised
 * boundary, defaulting to `array.length`.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param subarray The contiguous sequence to match with `===`; an empty input matches a boundary.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `array.length for an empty subarray; otherwise array.length - 1`.
 * @returns The matching start index, or `-1` when no subsequence matches.
 * @throws {TypeError} If `array` or `subarray` is not a supported array-like value, or an observed `length`
 * is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.lastIndexOfSub(['a', 'b', 'a'], ['a', 'b']);   // => 0
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#lastindexofsubarray-subarray-fromindex
 */
import { lastIndexOfSub } from '../index.js';
export = lastIndexOfSub;
