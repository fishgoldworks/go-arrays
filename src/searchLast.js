'use strict';

const { first } = require('./internal/matching');

/**
 * Returns the value and index of the last literal or predicate match.
 *
 * An array target is one literal value. A bare function is a synchronous predicate; use `literal(fn)`
 * to match a function by identity. Literal matching uses `===` and skips holes; predicates can observe
 * holes as `undefined`. A record distinguishes an actual `undefined` match from no match. Callbacks
 * are synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with
 * `this` bound to the original collection. The starting length is captured: later value changes can be
 * seen, but appended positions are not visited.
 *
 * Predicates are invoked directly, without reading their `call` property.
 *
 * @template T
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0`
 * through `2^32 - 1`.
 * @param {import('../index.js').Target<T>} target One literal or synchronous predicate. An array is
 * literal; use `literal(fn)` for function data.
 * @param {number} [fromIndex] The finite safe-integer starting position; negative indexes are relative
 * to length. Defaults to `array.length - 1`.
 * @returns {import('../index.js').Match<T> | undefined} A `{ value, index }` record for the match, or
 * `undefined` when there is no match.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.searchLast(['a', 'b', 'a'], 'a');  // => { value: 'a', index: 2 }
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#searchlastarray-target-fromindex
 */
function searchLast(array, target, fromIndex) {
  const result = first(array, target, fromIndex, true);

  return result;
}

module.exports = searchLast;
