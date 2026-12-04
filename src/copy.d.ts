/**
 * Creates a shallow array copy of a selected range.
 *
 * Negative bounds are relative to the captured length and clamp to the input. Reversed ranges return `[]`.
 * Reads present positions without consulting `constructor`, `Symbol.species`, `slice` or iteration
 * protocols.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @param [toIndex] The finite safe-integer exclusive end boundary; negative indexes are relative to length.
 * Defaults to `array.length`.
 * @returns A new ordinary array for the half-open range, preserving holes and item references.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If a range boundary is not a number.
 * @throws {RangeError} If a range boundary is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.copy([0, 1, 2, 3], 1, 3);    // => [1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#copyarray-fromindex-toindex
 */
import { copy } from '../index.js';
export = copy;
