/**
 * Creates batches containing at most the requested number of positions.
 *
 * The last batch can be shorter. Holes and item references are preserved. Present batch elements and outer
 * batch entries are own data properties, bypassing inherited setters and readonly slots. This groups data;
 * it does not schedule work or limit concurrency.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param size The positive safe-integer maximum number of positions per batch.
 * @returns A new array of ordinary batch arrays, or `[]` for empty input.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `size` is not a number.
 * @throws {RangeError} If `size` is not a positive safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.chunk([101, 102, 103, 104, 105], 2);   // => [[101, 102], [103, 104], [105]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#chunkarray-size
 */
import { chunk } from '../index.js';
export = chunk;
