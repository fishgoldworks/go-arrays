'use strict';

const { mutableArray } = require('./internal/validate');
const { range } = require('./internal/bounds');
const { removeSpan } = require('./internal/mutation');

/**
 * Removes a selected half-open range from an array.
 *
 * Negative bounds are relative to length and clamp to the input. A reversed range removes nothing. Removed
 * values are not returned; array subclass species hooks are not consulted for discarded results.
 *
 * Bounds are normalised against the first validated length. Native splice/copyWithin delegates may read
 * length again; a Proxy that changes its reported length between reads has no single-snapshot guarantee.
 * Ordinary-array and subclass paths can differ for such a Proxy. TypeScript keeps destination alternatives
 * in callback and return types; tuple lengths and subclass-only members are not promised after removal.
 *
 * @template T
 * @param {T[]} array The actual array to update in place.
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
 * A.removeRange([0, 1, 2, 3], 1, 3);   // => [0, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#removerangearray-fromindex-toindex
 */
function removeRange(array, fromIndex, toIndex) {
  const length = mutableArray(array);
  const [start, end] = range(length, fromIndex, toIndex);

  return removeSpan(array, start, end, length);
}

module.exports = removeRange;
