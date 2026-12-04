/**
 * Creates a multiset difference by subtracting later occurrences from the first input.
 *
 * Each later occurrence removes at most one matching occurrence. Matching uses `===`; `NaN` survives
 * subtraction. Later inputs are read before the first. Holes read as `undefined`.
 *
 * Captured values and result entries are own data properties, unaffected by inherited numeric setters or
 * readonly slots.
 *
 * @param arrays The array-like inputs. Each length is validated before indexed values are read.
 * @returns A new dense array of surviving first-input occurrences in their original order, or `[]` with no
 * inputs.
 * @throws {TypeError} If an input is not a supported array-like value, or its observed `length` is invalid.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.diff([1, 1, 2], [1]);        // => [1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#diffarrays
 */
import { diff } from '../index.js';
export = diff;
