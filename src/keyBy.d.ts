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
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param keySelector A synchronous function called with `(value, index, array)` and `this` bound to the
 * original input. Computes one key per present item.
 * @param [options] Duplicate policy: `{ duplicates: 'error' | 'first' | 'last' }`. Must be a non-null,
 * non-array object. Defaults to `{ duplicates: 'error' }`.
 * @returns A new map containing the selected original item for each key, in first-key encounter order.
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
import { keyBy } from '../index.js';
export = keyBy;
