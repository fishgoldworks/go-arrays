'use strict';

const toArray = require('./toArray');

/**
 * Creates an array by copying the first input and concatenating the remaining values.
 *
 * The first input is copied positionally, regardless of its spreadability flag. Later inputs follow
 * native `Symbol.isConcatSpreadable` rules; arrays normally spread and scalars remain single values.
 * Holes and item references are preserved.
 *
 * @param {unknown[]} arrays The first input must be array-like; later arguments use native
 * concatenation spreadability.
 * @returns {unknown[]} A new array containing the copied first input and the concatenated values, or
 * `[]` with no arguments.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {RangeError} if the resulting array would exceed the maximum array length.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.concat([1], [2], 3);         // => [1, 2, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#concatarrays
 */
function concat(...arrays) {
  if (arrays.length === 0) {
    return [];
  }

  let result = toArray(arrays[0]);

  for (let i = 1; i < arrays.length; i++) result = Array.prototype.concat.call(result, arrays[i]);

  return result;
}

module.exports = concat;
