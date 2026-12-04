'use strict';

const { arrayLike, callback } = require('./internal/validate');

/**
 * Groups all present values by a selected key.
 *
 * Group arrays are distinct; their items retain the original references. Empty input returns an empty map.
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
 * @returns {Map<K, T[]>} A new map of fresh group arrays, preserving first-key encounter order and source
 * order within each group.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `keySelector` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * [...A.groupBy(['open', 'closed', 'open'], status => status)];  // => [['open', ['open', 'open']], ['closed', ['closed']]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#groupbyarray-keyselector
 */
function groupBy(array, keySelector) {
  const length = arrayLike(array);

  callback(keySelector, 'keySelector');
  const source = Object(array);
  const result = new Map();

  for (let i = 0; i < length; i++) {
    if (!(i in source)) continue;
    const value = source[i];
    const key = Reflect.apply(keySelector, array, [value, i, array]);
    const group = result.get(key);

    if (group) {
      const index = group.length;

      if (index in group)
        Object.defineProperty(group, index, { value, writable: true, enumerable: true, configurable: true });
      else group[index] = value;
    } else result.set(key, [value]);
  }

  return result;
}

module.exports = groupBy;
