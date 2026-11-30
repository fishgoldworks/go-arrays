/**
 * Creates a shallow array copy of an array-like value.
 *
 * Accepts strings and typed arrays, but does not consume arbitrary iterables. Inherited indexed values become
 * own result properties; item references are retained. Present output values are own data properties,
 * bypassing inherited setters and readonly slots.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @returns A new ordinary array containing the indexed values and preserving absent positions.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.toArray('ab');               // => ['a', 'b']
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#toarrayarray
 */
import { toArray } from '../index.js';
export = toArray;
