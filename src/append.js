'use strict';

const { mutableArray, capacity } = require('./internal/validate');

/**
 * Adds individual values to the end of an array.
 *
 * Each value is data, including arrays and functions. In TypeScript, inferred union-array destinations only
 * accept values valid for every member; narrow the destination when needed.
 *
 * Returned TypeScript aliases preserve destination alternatives and widen mutable tuples to element arrays.
 * Native array methods and explicitly widened aliases can still bypass these type constraints.
 *
 * @template T
 * @param {T[]} array The actual array to update in place.
 * @param {T[]} values Individual values to add; arrays and functions remain data.
 * @returns {T[]} The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {RangeError} If the resulting array would exceed the maximum array length.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.append([1], 2, 3);           // => [1, 2, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#appendarray-values
 */
function append(array, ...values) {
  const length = mutableArray(array);

  capacity(length, values.length);
  for (let i = 0; i < values.length; i++) array[length + i] = values[i];

  return array;
}

module.exports = append;
