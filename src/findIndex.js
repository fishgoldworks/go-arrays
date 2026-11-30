'use strict';

const { first } = require('./internal/matching');

/**
 * Returns the index of the first value matching a literal target or predicate.
 *
 * An array target is one literal value. A bare function is a synchronous predicate; use `literal(fn)`
 * to match a function by identity. Literal matching uses `===` and skips holes; predicates can observe
 * holes as `undefined`. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured:
 * later value changes can be seen, but appended positions are not visited.
 *
 * Predicates are invoked directly, without reading their `call` property.
 *
 * @template T
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0`
 * through `2^32 - 1`.
 * @param {import('../index.js').Target<T>} target One literal or synchronous predicate. An array is
 * literal; use `literal(fn)` for function data.
 * @param {number} [fromIndex] The finite safe-integer starting position; negative indexes are relative
 * to length. Defaults to `0`.
 * @returns {number} The matching source index, or `-1` when there is no match.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.findIndex([1, 2, 3], n => n > 1);  // => 1
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#findindexarray-target-fromindex
 */
function findIndex(array, target, fromIndex) {
  const result = first(array, target, fromIndex, false);

  return result === undefined ? -1 : result.index;
}

module.exports = findIndex;
