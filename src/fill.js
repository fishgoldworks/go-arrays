'use strict';

const { mutableArray } = require('./internal/validate');
const { range } = require('./internal/bounds');

/**
 * Sets every position in a selected array range to one value.
 *
 * The range is half-open and does not extend the array. Reversed ranges do nothing. The same supplied
 * reference is stored in every selected position. Native fill may reread the receiver length after
 * validation; getter side effects are not frozen. TypeScript checks the common writable element domain and
 * preserves destination alternatives in the returned element-array type.
 *
 * @template T
 * @param {T[]} array The actual array to update in place.
 * @param {T} value The literal value to write.
 * @param {number} [fromIndex] The finite safe-integer starting position; negative indexes are relative to
 * length. Defaults to `0`.
 * @param {number} [toIndex] The finite safe-integer exclusive end boundary; negative indexes are relative
 * to length. Defaults to `array.length`.
 * @returns {T[]} The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If a range boundary is not a number.
 * @throws {RangeError} If a range boundary is not a safe integer.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.fill([0, 1, 2], 9, -2);      // => [0, 9, 9]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#fillarray-value-fromindex-toindex
 */
function fill(array, value, fromIndex, toIndex) {
  const [start, end] = range(mutableArray(array), fromIndex, toIndex);

  return Array.prototype.fill.call(array, value, start, end);
}

module.exports = fill;
