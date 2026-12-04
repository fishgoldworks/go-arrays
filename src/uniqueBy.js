'use strict';

const { arrayLike, callback } = require('./internal/validate');

/**
 * Returns the first present value for each selected key.
 *
 * Keys use SameValueZero: `NaN` and signed zeros match; object and function keys use identity. Selectors
 * run once per present source item. Absent positions are skipped, but inherited indexed values are visited.
 * Callbacks are synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with
 * `this` bound to the original collection. The starting length is captured: later value changes can be
 * seen, but appended positions are not visited.
 *
 * Selectors are invoked directly, ignoring their own `call` property. Array results create own data entries
 * even over inherited numeric setters or readonly slots.
 *
 * @template T, K
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0` through
 * `2^32 - 1`.
 * @param {import('../index.js').Callback<T, K>} keySelector A synchronous function called with `(value,
 * index, array)` and `this` bound to the original input. Computes one key per present item.
 * @returns {T[]} A new dense array of first representatives in source order, retaining original item
 * references.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `keySelector` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.uniqueBy([{ id: 7, name: 'First' }, { id: 8 }, { id: 7, name: 'Later' }], user => user.id);  // => [{ id: 7, name: 'First' }, { id: 8 }]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#uniquebyarray-keyselector
 */
function uniqueBy(array, keySelector) {
  const length = arrayLike(array);

  callback(keySelector, 'keySelector');
  const source = Object(array);
  const seen = new Set();
  const result = [];

  for (let i = 0; i < length; i++) {
    if (!(i in source)) continue;
    const value = source[i];
    const key = Reflect.apply(keySelector, array, [value, i, array]);

    if (!seen.has(key)) {
      seen.add(key);
      const index = result.length;

      if (index in result)
        Object.defineProperty(result, index, { value, writable: true, enumerable: true, configurable: true });
      else result[index] = value;
    }
  }

  return result;
}

module.exports = uniqueBy;
