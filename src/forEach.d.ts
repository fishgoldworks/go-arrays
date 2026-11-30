/**
 * Visits each present value with a callback and returns the original collection.
 *
 * The library does not write to the collection, but the callback may mutate it. Absent positions are
 * skipped. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured:
 * later value changes can be seen, but appended positions are not visited.
 *
 * Callbacks are invoked without reading their `call` property; bound functions and arrows keep their normal
 * receiver semantics.
 * Numeric-keyed array-like records preserve element inference and the original collection type.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param fn A synchronous function called with `(value, index, array)` and `this` bound to the
 * original input. Its result is ignored.
 * @returns The exact original collection; callback results are ignored.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When an invalid callback or rule configuration.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.forEach([1, 2], (value, index, array) => { array[index] = value * 2; });   // => [2, 4]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#foreacharray-fn
 */
import { forEach } from '../index.js';
export = forEach;
