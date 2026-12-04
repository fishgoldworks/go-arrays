/**
 * Creates two arrays of present values: predicate matches and nonmatches.
 *
 * Calls the predicate once per present item. Truthy results select the first array; other results select
 * the second. A sound type guard narrows both results. Callbacks are synchronous, are not awaited and
 * receive `(value, originalIndex, originalCollection)` with `this` bound to the original collection. The
 * starting length is captured: later value changes can be seen, but appended positions are not visited.
 *
 * Both output groups create own data properties, bypassing inherited numeric setters and readonly slots.
 * Callbacks are invoked without reading their `call` property; bound functions and arrows keep their normal
 * receiver semantics. Numeric-keyed array-like records preserve element inference in both output groups.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param predicate A synchronous function called with `(value, index, array)` and `this` bound to the
 * original input. Truthy results select a match.
 * @returns Two new dense arrays, `[matched, unmatched]`, preserving source order and item references.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `predicate` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.partition([1, 2, 3, 4], n => n % 2 === 0);   // => [[2, 4], [1, 3]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#partitionarray-predicate
 */
import { partition } from '../index.js';
export = partition;
