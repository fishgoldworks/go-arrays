/**
 * Reverses array positions in place.
 *
 * Positional holes are preserved. Native reverse may reread the receiver length after validation.
 * TypeScript preserves destination alternatives in the returned element-array type, not original tuple
 * positions.
 *
 * @param array The actual array to update in place.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.reverse([1, 2, 3]);          // => [3, 2, 1]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#reversearray
 */
import { reverse } from '../index.js';
export = reverse;
