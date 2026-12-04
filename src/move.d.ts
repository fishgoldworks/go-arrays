/**
 * Moves one array position to its final destination index.
 *
 * Both positions must exist, even for empty input; negative positions are relative to the original length.
 * The destination is the final index and does not clamp. Both indexes are validated before writes. A
 * same-position move does nothing; holes are preserved. TypeScript preserves destination alternatives in
 * the returned element-array type, not original tuple positions.
 *
 * @param array The actual array to update in place.
 * @param fromIndex The finite safe-integer source position; negative indexes are relative to the original
 * length. Must identify an existing position.
 * @param toIndex The finite safe-integer final destination position; negative indexes are relative to the
 * original length. Must identify an existing position.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer or does not identify an existing position.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.move(['overview', 'files', 'activity', 'settings'], 1, 3);   // => ['overview', 'activity', 'settings', 'files']
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#movearray-fromindex-toindex
 */
import { move } from '../index.js';
export = move;
