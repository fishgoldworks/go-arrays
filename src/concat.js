'use strict';

const toArray = require('./toArray');

/**
 * Creates an array by copying the first input and concatenating the remaining values.
 *
 * The first input is copied positionally without consulting its own spreadability or constructor hooks.
 * Later inputs follow native `Symbol.isConcatSpreadable` and length-coercion rules; arrays normally spread
 * and scalars remain single values. Holes and item references are preserved. Each later argument is
 * concatenated by a separate native call on the accumulated array. Global changes to `Array.prototype` or
 * `Array[Symbol.species]` can therefore affect intermediate arrays, including their spreading and inherited
 * numeric getters.
 *
 * @param {unknown[]} arrays The first input must be array-like; later arguments use native concatenation
 * spreadability.
 * @returns {unknown[]} A new array containing the copied first input and the concatenated values, or `[]`
 * with no arguments.
 * @throws {TypeError} If a supplied first input is not a supported array-like value, or its observed
 * `length` is invalid.
 * @throws {TypeError} If native concatenation cannot convert a later spreadable length to a number, or its
 * combined length exceeds `Number.MAX_SAFE_INTEGER`.
 * @throws {RangeError} If native concatenation's final array length is outside `0` through `2^32 - 1`.
 * @throws Errors from later-input coercion, accessors or proxies propagate.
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
