/**
 * Replaces the last match in an array with a value or callback result.
 *
 * An array target is one literal value. A bare replacement function is invoked for each selected
 * match; use `literal(fn)` to store function data. Matches are selected before replacements run.
 * Callbacks receive the current value and original index, and can affect later values. Removed
 * positions are not recreated. Results are stored without awaiting them; previous writes are not
 * rolled back after an error. Callbacks are synchronous, are not awaited and receive `(value,
 * originalIndex, originalCollection)` with `this` bound to the original collection. The starting
 * length is captured: later value changes can be seen, but appended positions are not visited.
 * Predicate and replacement callbacks are invoked without reading their `call` property. Bound
 * functions and arrows retain their normal receiver semantics.
 * Replacement types preserve the destination alternatives: results must fit every possible array.
 * Callback collections and returned aliases widen mutable tuples to element arrays, not fixed positions.
 * Inferred callable replacements are checked as callbacks even for broad object-valued destinations.
 *
 * @param array The actual array to update in place.
 * @param target One literal or synchronous predicate. An array is literal; use `literal(fn)` for
 * function data.
 * @param replacement The replacement value or synchronous callback; wrap a function with `literal` to
 * store it as data.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to
 * length. Defaults to `array.length - 1`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} When an invalid mutation target or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier
 * mutations are not rolled back.
 * @example
 * A.replaceLast([1, 2, 1], 1, 9);  // => [1, 2, 9]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#replacelastarray-target-replacement-fromindex
 */
import { replaceLast } from '../index.js';
export = replaceLast;
