'use strict';

const { arrayLike, callback } = require('./internal/validate');

/**
 * Visits each present value with a callback and returns the original collection.
 *
 * The library does not write to the collection, but the callback may mutate it. Absent positions are
 * skipped. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured: later
 * value changes can be seen, but appended positions are not visited.
 *
 * Callbacks are invoked without reading their `call` property; bound functions and arrows keep their normal
 * receiver semantics. Numeric-keyed array-like records preserve element inference and the original
 * collection type.
 *
 * @template T, R
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0` through
 * `2^32 - 1`.
 * @param {import('../index.js').Callback<T, R>} fn A synchronous function called with `(value, index,
 * array)` and `this` bound to the original input. Its result is ignored.
 * @returns {ArrayLike<T>} The exact original collection; callback results are ignored.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `fn` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * const input = [1, 2];
 * const visited = [];
 * const original = A.forEach(input, value => visited.push(value));
 *
 * visited;                       // => [1, 2]
 * original === input;            // => true
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#foreacharray-fn
 */
function forEach(array, fn) {
  const length = arrayLike(array);

  callback(fn);
  const source = Object(array);

  for (let i = 0; i < length; i++) {
    if (!(i in source)) continue;
    const value = source[i];

    Reflect.apply(fn, array, [value, i, array]);
  }

  return array;
}

module.exports = forEach;
