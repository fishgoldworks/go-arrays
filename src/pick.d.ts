/**
 * Returns values at the requested positions in request order.
 *
 * Negative indexes are relative to the original length. Duplicate requests remain duplicates. Source holes
 * read as `undefined`. The index array is unchanged; its length is captured once and each request is
 * validated. Every request creates an own result data property, including an `undefined` result.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param indexes An actual array of finite safe-integer indexes, with negative indexes relative to the
 * original length.
 * @returns A new dense array with one value per requested index; out-of-range positions produce
 * `undefined`.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.pick(['a', 'b', 'c'], [2, 0, -1]);   // => ['c', 'a', 'c']
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#pickarray-indexes
 */
import { pick } from '../index.js';
export = pick;
