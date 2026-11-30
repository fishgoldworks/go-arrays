/**
 * Removes requested array positions without changing the index list.
 *
 * Accepts an index array or variadic indexes, but not an array mixed with extra indexes. Resolves all
 * indexes against the original length and validates them before writes. Duplicate requests remove
 * once; out-of-range requests are ignored. Zero requests do nothing.
 *
 * With zero requests, only the destination is validated; no request element is read. Index
 * getters may change the destination, but negative requests are resolved against its original
 * validated length. TypeScript keeps destination alternatives in callback and return types; tuple
 * lengths and subclass-only members are not promised after removal.
 *
 * @param array The actual array to update in place.
 * @param positions Finite safe-integer indexes, supplied individually or as one index array. Negative
 * indexes are relative to the original length.
 * @returns The same input array, updated in place.
 * @throws {TypeError} When an invalid mutation target or invalid observable length.
 * @throws {TypeError} When nonnumeric indexes or an index array mixed with extra indexes; `RangeError`
 * for non-finite, fractional or unsafe indexes.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier
 * mutations are not rolled back.
 * @example
 * A.removeAt([0, 1, 2, 3], [1, 3]);  // => [0, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#removeatarray-positions
 */
import { removeAt } from '../index.js';
export = removeAt;
