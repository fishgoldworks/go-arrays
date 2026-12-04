/**
 * Removes requested positions from an array.
 *
 * Accepts an index array or variadic indexes, but not an array mixed with extra indexes. Resolves all
 * indexes against the original length and validates them before writes. Duplicate requests remove once;
 * out-of-range requests are ignored. Zero requests do nothing.
 *
 * With zero requests, only the destination is validated; no request element is read. Index getters may
 * change the destination, but negative requests are resolved against its original validated length.
 * TypeScript keeps destination alternatives in callback and return types; tuple lengths and subclass-only
 * members are not promised after removal.
 *
 * The library does not write to a separate index array. If it aliases the destination, the shared array is
 * compacted after its requests have been read.
 *
 * @param array The actual array to update in place.
 * @param positions Finite safe-integer indexes, supplied individually or as one index array. Negative
 * indexes are relative to the original length.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number, or an index array is mixed with extra index arguments.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.removeAt([0, 1, 2, 3], [1, 3]);  // => [0, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#removeatarray-positions
 */
import { removeAt } from '../index.js';
export = removeAt;
