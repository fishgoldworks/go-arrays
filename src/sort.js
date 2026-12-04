'use strict';

const { mutableArray, callback } = require('./internal/validate');

/**
 * Sorts an array in place using native array sorting rules.
 *
 * Without a comparator, native string ordering applies. A comparator orders by a negative, zero or positive
 * result. This follows native comparator-result coercion; it is distinct from `orderBy` finite-number
 * validation. The comparator is called with an `undefined` receiver and two values, not an array argument.
 * Strict callbacks observe undefined as this; bound and non-strict functions retain normal receiver
 * semantics. TypeScript preserves destination alternatives in the returned element-array type. Native
 * sorting may reread length and follows the host stability guarantees.
 *
 * @template T
 * @param {T[]} array The actual array to update in place.
 * @param {(this: undefined, left: T, right: T) => number} [compareFn] The native sort comparator; a
 * negative/zero/positive result orders the pair. Defaults to `undefined (native string ordering)`.
 * @returns {T[]} The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If `compareFn` is defined but is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier mutations are
 * not rolled back.
 * @example
 * A.sort([10, 2, 1], (a, b) => a - b);   // => [1, 2, 10]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#sortarray-comparefn
 */
function sort(array, compareFn) {
  mutableArray(array);
  if (compareFn !== undefined) callback(compareFn, 'compareFn');

  return Array.prototype.sort.call(array, compareFn);
}

module.exports = sort;
