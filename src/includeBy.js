'use strict';

const { selectByMembership } = require('./internal/membership');

/**
 * Returns present values whose selected keys are included in a supplied key collection.
 *
 * Snapshots keys before invoking source selectors. Array-like keys take precedence over iteration;
 * strings supply UTF-16 indexed values and holes are skipped. Other finite iterables are consumed
 * once. An infinite iterable need not terminate. This is membership filtering, not multiset
 * subtraction. Keys use SameValueZero: `NaN` and signed zeros match; object and function keys use
 * identity. Selectors run once per present source item. Absent positions are skipped, but inherited
 * indexed values are visited. Callbacks are synchronous, are not awaited and receive `(value,
 * originalIndex, originalCollection)` with `this` bound to the original collection. The starting
 * length is captured: later value changes can be seen, but appended positions are not visited.
 *
 * Selectors are invoked directly, ignoring their own `call` property. Array results create own data
 * entries even over inherited numeric setters or readonly slots.
 *
 * @template T, K
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0`
 * through `2^32 - 1`.
 * @param {ArrayLike<K> | Iterable<K>} keys Keys to snapshot before source selectors run. Iterables
 * must be finite; array-like inputs take precedence.
 * @param {import('../index.js').Callback<T, K>} keySelector A synchronous function called with
 * `(value, index, array)` and `this` bound to the original input. Computes one key per present item.
 * @returns {T[]} A new dense array of retained values in source order, including every retained
 * duplicate and original reference.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When an invalid callback or rule configuration.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.includeBy([{ id: 1 }, { id: 1 }, { id: 2 }], [1], user => user.id);  // => [{ id: 1 }, { id: 1 }]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#includebyarray-keys-keyselector
 */
function includeBy(array, keys, keySelector) {
  return selectByMembership(array, keys, keySelector, true);
}

module.exports = includeBy;
