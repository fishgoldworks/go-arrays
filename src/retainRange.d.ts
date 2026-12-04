/**
 * Retains only a selected half-open range of an array.
 *
 * Negative bounds are relative to length and clamp to the input. A reversed range empties the array.
 *
 * Bounds are normalised against the first validated length. Native copyWithin reads length again before
 * moving values; a Proxy that changes its reported length between reads has no single-snapshot guarantee.
 * TypeScript keeps destination alternatives in callback and return types; tuple lengths and subclass-only
 * members are not promised after removal.
 *
 * @param array The actual array to update in place.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @param [toIndex] The finite safe-integer exclusive end boundary; negative indexes are relative to length.
 * Defaults to `array.length`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If a range boundary is not a number.
 * @throws {RangeError} If a range boundary is not a safe integer.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.retainRange([0, 1, 2, 3], 1, 3);   // => [1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#retainrangearray-fromindex-toindex
 */
import { retainRange } from '../index.js';
export = retainRange;
