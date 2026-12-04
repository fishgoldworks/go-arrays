/**
 * Creates an iterable iterator over a positional range.
 *
 * Bounds are absolute, not end-relative. `-1` is an exclusive reverse-end sentinel. The inferred step
 * points towards the endpoint; an explicit step must be nonzero and point in that direction. Length is
 * captured at creation, values are read live, holes yield `undefined`, and completion is permanent.
 *
 * `Symbol.iterator` returns this same iterator, retaining `hasNext` and the checked completion-result type.
 * `hasNext` does not read source values. A thrown indexed read leaves that position available to retry.
 * This positional iterator owns no external resource; an early for-of exit leaves its remaining positions
 * resumable.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param [fromIndex] The absolute start (inclusive) bound; `-1` is permitted for reverse termination.
 * Defaults to `0`.
 * @param [toIndex] The absolute end (exclusive) bound; `-1` is permitted for reverse termination. Defaults
 * to `array.length`.
 * @param [step] A nonzero finite safe integer that points towards the end bound. Defaults to `1 forwards;
 * -1 backwards`.
 * @returns A new iterator with `next()`, `hasNext()` and `Symbol.iterator`; completion returns `{ value:
 * undefined, done: true }`.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If a bound or `step` is not a number.
 * @throws {RangeError} If a bound or `step` is not a safe integer, a bound is outside the allowed absolute
 * range, or `step` is zero or points away from the endpoint.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * [...A.iterator([10, 20, 30], 2, -1)];  // => [30, 20, 10]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#iteratorarray-fromindex-toindex-step
 */
import { iterator } from '../index.js';
export = iterator;
