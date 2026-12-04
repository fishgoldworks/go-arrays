/**
 * Shuffles array positions in place using Fisher–Yates swaps.
 *
 * Uses `Math.random` and preserves positional holes. The result is nondeterministic and is not suitable for
 * cryptographic selection. TypeScript preserves destination alternatives in the returned element-array
 * type, not original tuple positions.
 *
 * @param array The actual array to update in place.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.shuffle([1, 2, 3]).length;   // => 3
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#shufflearray
 */
import { shuffle } from '../index.js';
export = shuffle;
