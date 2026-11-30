/**
 * Counts present values by a selected key.
 *
 * Does not retain grouped items. An empty input produces an empty map; an absent lookup returns
 * `undefined`. Keys use SameValueZero: `NaN` and signed zeros match; object and function keys use
 * identity. Selectors run once per present source item. Absent positions are skipped, but inherited
 * indexed values are visited. Callbacks are synchronous, are not awaited and receive `(value,
 * originalIndex, originalCollection)` with `this` bound to the original collection. The starting
 * length is captured: later value changes can be seen, but appended positions are not visited.
 *
 * Selectors are invoked directly, ignoring their own `call` property. Array results create own data
 * entries even over inherited numeric setters or readonly slots.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param keySelector A synchronous function called with `(value, index, array)` and `this` bound to
 * the original input. Computes one key per present item.
 * @returns A new map from each key to its occurrence count, in first-key encounter order.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When an invalid callback or rule configuration.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * [...A.countBy(['open', 'closed', 'open'], status => status)];  // => [['open', 2], ['closed', 1]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#countbyarray-keyselector
 */
import { countBy } from '../index.js';
export = countBy;
