'use strict';

const { arrayLike, callback } = require('./internal/validate');

/**
 * Returns present values for which a predicate produces a truthy result.
 *
 * Absent positions are skipped. A sound type guard narrows the result. Callbacks are synchronous, are not
 * awaited and receive `(value, originalIndex, originalCollection)` with `this` bound to the original
 * collection. The starting length is captured: later value changes can be seen, but appended positions are
 * not visited.
 *
 * Retained values are created as own data properties, bypassing inherited numeric setters and readonly
 * slots. Callbacks are invoked without reading their `call` property; bound functions and arrows keep their
 * normal receiver semantics.
 *
 * @template T
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0` through
 * `2^32 - 1`.
 * @param {import('../index.js').Predicate<T>} fn A synchronous function called with `(value, index, array)`
 * and `this` bound to the original input. Truthy results select a match.
 * @returns {T[]} A new dense array of retained values in source order, with original item references.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `fn` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.filter([0, 1, 2], n => n > 0);   // => [1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#filterarray-fn
 */
function filter(array, fn) {
  const length = arrayLike(array);

  callback(fn);
  const source = Object(array);
  const result = [];

  for (let i = 0; i < length; i++) {
    if (!(i in source)) continue;
    const value = source[i];

    if (Reflect.apply(fn, array, [value, i, array])) {
      const index = result.length;

      if (index in result) {
        Object.defineProperty(result, index, { value, writable: true, enumerable: true, configurable: true });
      } else result[index] = value;
    }
  }

  return result;
}

module.exports = filter;
