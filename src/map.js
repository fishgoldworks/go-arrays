'use strict';

const { arrayLike, callback } = require('./internal/validate');

/**
 * Creates an array by transforming each present value.
 *
 * Callback results are stored without awaiting them. Callbacks are synchronous, are not awaited and
 * receive `(value, originalIndex, originalCollection)` with `this` bound to the original collection.
 * The starting length is captured: later value changes can be seen, but appended positions are not
 * visited.
 *
 * Present results are created as own data properties, bypassing inherited numeric setters and readonly slots.
 * Callbacks are invoked without reading their `call` property; bound functions and arrows keep their normal
 * receiver semantics.
 * Numeric-keyed array-like records preserve element and callback-result inference.
 *
 * @template T, R
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0`
 * through `2^32 - 1`.
 * @param {import('../index.js').Callback<T, R>} fn A synchronous function called with `(value, index,
 * array)` and `this` bound to the original input. Its result becomes the mapped value.
 * @returns {R[]} A new array of callback results, preserving absent positions.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When an invalid callback or rule configuration.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.map([1, 2], n => n * 2);     // => [2, 4]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#maparray-fn
 */
function map(array, fn) {
  const length = arrayLike(array);

  callback(fn);
  const source = Object(array);
  const result = new Array(length);

  for (let i = 0; i < length; i++) {
    if (!(i in source)) continue;
    const value = source[i];
    const mapped = Reflect.apply(fn, array, [value, i, array]);

    if (i in result) {
      Object.defineProperty(result, i, { value: mapped, writable: true, enumerable: true, configurable: true });
    } else result[i] = mapped;
  }

  return result;
}

module.exports = map;
