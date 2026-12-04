'use strict';

const { mutableArray, arrayLike, integer } = require('./internal/validate');
const { compact } = require('./internal/mutation');

/**
 * Removes requested positions from an array.
 *
 * Accepts an index array or variadic indexes, but not an array mixed with extra indexes. Resolves all
 * indexes against the original length and validates them before writes. Duplicate requests remove once;
 * out-of-range requests are ignored. Zero requests do nothing.
 *
 * With zero requests, only the destination is validated; no request element is read. Index getters may
 * change the destination, but negative requests are resolved against its original validated length.
 * TypeScript keeps destination alternatives in callback and return types; tuple lengths and subclass-only
 * members are not promised after removal.
 *
 * The library does not write to a separate index array. If it aliases the destination, the shared array is
 * compacted after its requests have been read.
 *
 * @template T
 * @param {T[]} array The actual array to update in place.
 * @param {number[] | [readonly number[]]} positions Finite safe-integer indexes, supplied individually or
 * as one index array. Negative indexes are relative to the original length.
 * @returns {T[]} The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number, or an index array is mixed with extra index arguments.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.removeAt([0, 1, 2, 3], [1, 3]);  // => [0, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#removeatarray-positions
 */
function removeAt(array, ...positions) {
  const length = mutableArray(array);

  if (positions.length === 0) {
    return array;
  }

  if (Array.isArray(positions[0]) && positions.length !== 1) {
    throw new TypeError('pass an index array or individual indexes, not both');
  }

  const indexes = Array.isArray(positions[0]) ? positions[0] : positions;
  const count = arrayLike(indexes, 'indexes');
  const selected = new Set();

  for (let i = 0; i < count; i++) {
    const raw = integer(indexes[i]);
    const index = raw < 0 ? length + raw : raw;

    if (index >= 0 && index < length) selected.add(index);
  }

  return selected.size === 0 ? array : compact(array, selected, false);
}

module.exports = removeAt;
