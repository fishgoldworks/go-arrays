'use strict';

const { arrayLike, callback } = require('./internal/validate');

/**
 * Indexes present values by a selected key and a duplicate-key policy.
 *
 * The default duplicate policy is `error`. `first` retains the first item; `last` replaces it without
 * moving the key. Empty input still validates options and returns an empty map. Duplicate errors expose
 * readonly `code`, `key`, `index` and `firstIndex`; keys are not stringified. Keys use SameValueZero: `NaN`
 * and signed zeros match; object and function keys use identity. Selectors run once per present source
 * item. Absent positions are skipped, but inherited indexed values are visited. Callbacks are synchronous,
 * are not awaited and receive `(value, originalIndex, originalCollection)` with `this` bound to the
 * original collection. The starting length is captured: later value changes can be seen, but appended
 * positions are not visited.
 *
 * Selectors are invoked directly, ignoring their own `call` property. Array results create own data entries
 * even over inherited numeric setters or readonly slots.
 *
 * @template T, K
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0` through
 * `2^32 - 1`.
 * @param {import('../index.js').Callback<T, K>} keySelector A synchronous function called with `(value,
 * index, array)` and `this` bound to the original input. Computes one key per present item.
 * @param {import('../index.js').KeyByOptions} [options] Duplicate policy: `{ duplicates: 'error' | 'first'
 * | 'last' }`. Must be a non-null, non-array object. Defaults to `{ duplicates: 'error' }`.
 * @returns {Map<K, T>} A new map containing the selected original item for each key, in first-key encounter
 * order.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `keySelector` is not a function.
 * @throws {TypeError} If `options` is invalid or its duplicate policy is unsupported.
 * @throws {Error} If a duplicate key occurs under `duplicates: 'error'`; its `code` is
 * `GO_ARRAYS_DUPLICATE_KEY`.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * [...A.keyBy([{ id: 1, name: 'Mina' }, { id: 2, name: 'Tama' }], user => user.id)];   // => [[1, { id: 1, name: 'Mina' }], [2, { id: 2, name: 'Tama' }]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#keybyarray-keyselector-options
 */
function keyBy(array, keySelector, options) {
  const length = arrayLike(array);

  callback(keySelector, 'keySelector');
  if (options !== undefined && (options === null || typeof options !== 'object' || Array.isArray(options))) {
    throw new TypeError('options must be an object');
  }

  const configured = options === undefined ? undefined : options.duplicates;
  const duplicates = configured === undefined ? 'error' : configured;

  if (duplicates !== 'error' && duplicates !== 'first' && duplicates !== 'last') {
    throw new TypeError("duplicates must be 'error', 'first', or 'last'");
  }

  const source = Object(array);
  const result = new Map();
  const firstIndexes = duplicates === 'error' ? new Map() : undefined;

  for (let i = 0; i < length; i++) {
    if (!(i in source)) continue;
    const value = source[i];
    const key = Reflect.apply(keySelector, array, [value, i, array]);

    if (result.has(key)) {
      // Do not stringify arbitrary user keys when reporting a collision.
      if (duplicates === 'error') {
        const error = new Error('duplicate key in keyBy');

        Object.defineProperties(error, {
          code: { value: 'GO_ARRAYS_DUPLICATE_KEY', enumerable: true },
          key: { value: key, enumerable: true },
          index: { value: i, enumerable: true },
          firstIndex: { value: firstIndexes.get(key), enumerable: true }
        });
        throw error;
      }

      if (duplicates === 'first') continue;
    }

    if (firstIndexes) firstIndexes.set(key, i);
    result.set(key, value);
  }

  return result;
}

module.exports = keyBy;
