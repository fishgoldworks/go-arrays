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
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param keySelector A synchronous function called with `(value, index, array)` and `this` bound to the
 * original input. Computes one key per present item.
 * @returns A new map of fresh group arrays, preserving first-key encounter order and source order within
 * each group.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `keySelector` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * [...A.groupBy(['open', 'closed', 'open'], status => status)];  // => [['open', ['open', 'open']], ['closed', ['closed']]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#groupbyarray-keyselector
 */
import Arrays = require('../index');
declare const groupBy: typeof Arrays.groupBy;
export = groupBy;
