'use strict';

const indexOf = require('./indexOf');

/**
 * Determines whether an array-like value contains a strictly equal value.
 *
 * Functions and arrays are always literal values. `NaN` does not match itself; signed zeros match.
 * Absent positions are skipped.
 *
 * @template T
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0`
 * through `2^32 - 1`.
 * @param {T} value The literal value to match with `===`.
 * @param {number} [fromIndex] The finite safe-integer starting position; negative indexes are relative
 * to length. Defaults to `0`.
 * @returns {boolean} `true` if a present value matches with `===`; otherwise `false`.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.contains([1, 2], 2);         // => true
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#containsarray-value-fromindex
 */
function contains(array, value, fromIndex) {
  return indexOf(array, value, fromIndex) !== -1;
}

module.exports = contains;
