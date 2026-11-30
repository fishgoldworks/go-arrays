/**
 * Removes a selected half-open range from an array.
 *
 * Negative bounds are relative to length and clamp to the input. A reversed range removes nothing.
 * Removed values are not returned; array subclass species hooks are not consulted for discarded
 * results.
 *
 * Bounds are normalized against the first validated length. Native splice/copyWithin delegates
 * may read length again; a Proxy that changes its reported length between reads has no
 * single-snapshot guarantee. Ordinary-array and subclass paths can differ for such a Proxy.
 * TypeScript keeps destination alternatives in callback and return types; tuple lengths and
 * subclass-only members are not promised after removal.
 *
 * @param array The actual array to update in place.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to
 * length. Defaults to `0`.
 * @param [toIndex] The finite safe-integer exclusive end boundary; negative indexes are relative to
 * length. Defaults to `array.length`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} When an invalid mutation target or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier
 * mutations are not rolled back.
 * @example
 * A.removeRange([0, 1, 2, 3], 1, 3);   // => [0, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#removerangearray-fromindex-toindex
 */
import { removeRange } from '../index.js';
export = removeRange;
