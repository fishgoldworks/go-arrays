'use strict';

const { arrayLike } = require('./internal/validate');
const { boundary, backwards } = require('./internal/bounds');

/**
 * Returns the starting index of the last contiguous subarray match.
 *
 * Each indexed pair compares with `===`; holes read as `undefined`. An empty subarray matches a normalised
 * boundary, defaulting to `array.length`.
 *
 * @template T
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0` through
 * `2^32 - 1`.
 * @param {ArrayLike<T>} subarray The contiguous sequence to match with `===`; an empty input matches a
 * boundary.
 * @param {number} [fromIndex] The finite safe-integer starting position; negative indexes are relative to
 * length. Defaults to `array.length for an empty subarray; otherwise array.length - 1`.
 * @returns {number} The matching start index, or `-1` when no subsequence matches.
 * @throws {TypeError} If `array` or `subarray` is not a supported array-like value, or an observed `length`
 * is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.lastIndexOfSub(['a', 'b', 'a'], ['a', 'b']);   // => 0
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#lastindexofsubarray-subarray-fromindex
 */
function lastIndexOfSub(array, subarray, fromIndex) {
  const length = arrayLike(array);
  const size = arrayLike(subarray, 'subarray');
  const start = backwards(fromIndex, length);

  if (size === 0) {
    return boundary(fromIndex, length, length);
  }

  const last = length - size;

  for (let i = Math.min(start, last); i >= 0; i--) {
    let j = 0;

    while (j < size && array[i + j] === subarray[j]) j++;
    if (j === size) {
      return i;
    }
  }

  return -1;
}

module.exports = lastIndexOfSub;
