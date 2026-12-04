'use strict';

const { arrayLike } = require('./internal/validate');

/**
 * Converts an array-like value to a shallow array copy.
 *
 * Accepts strings and typed arrays, but does not consume arbitrary iterables. Inherited indexed values
 * become own result properties; item references are retained. Present output values are own data
 * properties, bypassing inherited setters and readonly slots.
 *
 * @template T
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0` through
 * `2^32 - 1`.
 * @returns {T[]} A new ordinary array containing the indexed values and preserving absent positions.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.toArray('ab');               // => ['a', 'b']
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#toarrayarray
 */
function toArray(array) {
  const length = arrayLike(array);
  const source = Object(array);
  const result = new Array(length);

  for (let i = 0; i < length; i++) {
    if (!(i in source)) continue;
    const value = source[i];

    // Materialize a value even when an inherited slot is readonly or has a setter.
    if (i in result) {
      Object.defineProperty(result, i, { value, writable: true, enumerable: true, configurable: true });
    } else result[i] = value;
  }

  return result;
}

module.exports = toArray;
