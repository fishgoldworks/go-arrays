'use strict';

const { mutableArray, arrayLike } = require('./internal/validate');
const { removeSpan } = require('./internal/mutation');
const findLastIndex = require('./findLastIndex');

/**
 * Removes the last literal or predicate match from an array.
 *
 * An array target is one literal value. Bare functions are predicates; use `literal` for function data.
 * Searches backwards from the normalised `fromIndex`. Removing a match shifts later positions towards the
 * start, including positions above that starting index. Retained positions stay in source order and retain
 * holes where applicable. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured: later
 * value changes can be seen, but appended positions are not visited.
 *
 * After matching, removal uses the current array length. Native splice/copyWithin delegates may read length
 * again; a Proxy that changes its reported length between reads has no single-snapshot guarantee.
 * TypeScript keeps destination alternatives in callback and return types; tuple lengths and subclass-only
 * members are not promised after removal.
 *
 * @template T
 * @param {T[]} array The actual array to update in place.
 * @param {import('../index.js').Target<T>} target One literal or synchronous predicate. An array is
 * literal; use `literal(fn)` for function data.
 * @param {number} [fromIndex] The finite safe-integer starting position; negative indexes are relative to
 * length. Defaults to `array.length - 1`.
 * @returns {T[]} The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier mutations are
 * not rolled back.
 * @example
 * A.removeLast([1, 2, 1], 1);    // => [1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#removelastarray-target-fromindex
 */
function removeLast(array, target, fromIndex) {
  mutableArray(array);
  const index = findLastIndex(array, target, fromIndex);
  const length = arrayLike(array);

  if (index >= 0 && index < length) removeSpan(array, index, index + 1, length);

  return array;
}

module.exports = removeLast;
