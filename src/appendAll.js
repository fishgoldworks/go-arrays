'use strict';

const { mutableArray, arrayLike, capacity } = require('./internal/validate');

/**
 * Adds a list of values or one non-array value to the end of an array.
 *
 * An array is always a list of values; use `append` or an outer array to append an array-valued item.
 * Source length is captured once, self-appending is supported, and source holes become explicit
 * `undefined`. Values are read between writes, not snapshotted. In TypeScript, bulk values must be safe
 * both as data and as any statically possible expanded array; use `append` or an outer array for ambiguous
 * array-like/object data. Inferred union destinations require values valid for every member.
 *
 * Returned TypeScript aliases preserve destination alternatives and widen mutable tuples to element arrays.
 * Native array methods and explicitly widened aliases can still bypass these type constraints.
 *
 * @template T
 * @param {T[]} array The actual array to update in place.
 * @param {T[] | T} values An array of values to add, or one non-array value. An array-valued item needs an
 * outer array.
 * @returns {T[]} The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {RangeError} If the resulting array would exceed the maximum array length.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.appendAll([1], [2, 3]);      // => [1, 2, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#appendallarray-values
 */
function appendAll(array, values) {
  const length = mutableArray(array);
  const items = Array.isArray(values) ? values : [values];
  const count = arrayLike(items, 'values');

  capacity(length, count);
  for (let i = 0; i < count; i++) array[length + i] = items[i];

  return array;
}

module.exports = appendAll;
