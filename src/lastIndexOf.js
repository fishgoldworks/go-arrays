'use strict';

const { arrayLike } = require('./internal/validate');
const { backwards } = require('./internal/bounds');

/**
 * Returns the index of the last strictly equal value.
 *
 * Functions and arrays are literal values. Matching uses `===`, skips absent positions and never
 * matches `NaN`.
 *
 * @template T
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0`
 * through `2^32 - 1`.
 * @param {T} value The literal value to match with `===`.
 * @param {number} [fromIndex] The finite safe-integer starting position; negative indexes are relative
 * to length. Defaults to `array.length - 1`.
 * @returns {number} The matching source index, or `-1` when no present value matches.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.lastIndexOf([1, 2, 1], 1);   // => 2
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#lastindexofarray-value-fromindex
 */
function lastIndexOf(array, value, fromIndex) {
  const length = arrayLike(array);
  const source = Object(array);
  const start = backwards(fromIndex, length);

  for (let i = start; i >= 0; i--) {
    if (i in source && source[i] === value) {
      return i;
    }
  }

  return -1;
}

module.exports = lastIndexOf;
