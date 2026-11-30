'use strict';

const { arrayLike } = require('./internal/validate');
const { boundary } = require('./internal/bounds');
const { matches } = require('./internal/matching');

/**
 * Counts values matching a literal target or predicate.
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
 * @returns {number} The number of matching positions; `0` when there are no matches.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.count([1, 2, 1], 1);         // => 2
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#countarray-target-fromindex
 */
function count(array, target, fromIndex) {
  const length = arrayLike(array);
  const source = Object(array);
  const start = boundary(fromIndex, length);
  let count = 0;
  const readsAbsent = typeof target === 'function';

  for (let i = start; i < length; i++) {
    const present = i in source;
    const value = present || readsAbsent ? source[i] : undefined;

    if (matches(target, value, i, array, present)) count++;
  }

  return count;
}

module.exports = count;
