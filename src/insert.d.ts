/**
 * Adds individual values at a normalised array boundary.
 *
 * Negative indexes are relative to length; the boundary clamps to `[0, length]`. Each value remains
 * data. In TypeScript, inferred union-array destinations only accept values valid for every member;
 * narrow the destination when needed.
 *
 * Returned TypeScript aliases preserve destination alternatives and widen mutable tuples to element arrays.
 * They do not make native array-method typing universally sound; see the migration notes.
 *
 * @param array The actual array to update in place.
 * @param index The finite safe-integer insertion boundary; negative indexes are relative to length and
 * clamp to the input.
 * @param values Individual values to add; arrays and functions remain data.
 * @returns The same input array, updated in place.
 * @throws {TypeError} When an invalid mutation target or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws {RangeError} if the resulting array would exceed the maximum array length.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier
 * mutations are not rolled back.
 * @example
 * A.insert([1, 3], 1, 2);        // => [1, 2, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#insertarray-index-values
 */
import { insert } from '../index.js';
export = insert;
